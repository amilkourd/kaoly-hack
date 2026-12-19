-- v1 : RLS démo (lecture sans compte), fonctions RPC des agents, realtime, storage, comptes démo.
-- Choix : pas de mur de connexion. Lecture publique (anon) de toutes les tables ; AUCUNE écriture directe
-- par anon/authenticated : toutes les écritures passent par les fonctions RPC ci-dessous (security definer,
-- journalisées dans agent_actions) ou par des routes serveur avec la clé service_role.

-- ───────── vue techniciens en security_invoker ─────────
create or replace view public.techniciens with (security_invoker = true) as
  select * from public.employes where est_technicien;

-- ───────── RLS ─────────
do $$
declare t text;
begin
  foreach t in array array['sites','roles','app_config','clients','employes','planning','equipements','interventions',
    'factures','users','appels','messages','medias','rapports','validations','agent_actions','dataset_items','model_runs']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists demo_read on public.%I', t);
    execute format('create policy demo_read on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

-- ───────── realtime ─────────
do $$
declare t text;
begin
  foreach t in array array['interventions','validations','agent_actions','appels','messages','rapports','medias','dataset_items','model_runs']
  loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ───────── utilitaires ─────────
create or replace function public.demo_today() returns date
language sql stable set search_path = public as $$
  select coalesce((select value::date from public.app_config where key = 'demo_today'), current_date)
$$;

create or replace function public.distance_km(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision)
returns double precision language sql immutable as $$
  select case when lat1 is null or lat2 is null or lng1 is null or lng2 is null then null else
    2 * 6371 * asin(sqrt(power(sin(radians(lat2 - lat1) / 2), 2)
      + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2))) end
$$;

create or replace function public.log_action(p_agent text, p_action text, p_objet_type text, p_objet_id text, p_input jsonb, p_output jsonb, p_ok boolean default true)
returns void language sql security definer set search_path = public as $$
  insert into public.agent_actions (agent, action, objet_type, objet_id, input, output, ok)
  values (coalesce(p_agent, 'inconnu'), p_action, p_objet_type, p_objet_id, p_input, p_output, p_ok)
$$;

-- ───────── find_client ─────────
create or replace function public.find_client(
  p_query text default null, p_telephone text default null, p_site text default null,
  p_limit int default 5, p_agent text default 'agent_vocal')
returns table (id text, site text, raison_sociale text, enseigne text, adresse text, code_postal text, ville text,
  telephone text, segment text, nb_equipements bigint, score double precision, match text)
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_tel text := nullif(regexp_replace(coalesce(p_telephone, ''), '\D', '', 'g'), '');
  v_q text := nullif(lower(unaccent(trim(coalesce(p_query, '')))), '');
  v_digits text := nullif(regexp_replace(coalesce(p_query, ''), '\D', '', 'g'), '');
begin
  if v_tel like '0033%' then v_tel := '0' || substr(v_tel, 5);
  elsif v_tel like '33%' and length(v_tel) = 11 then v_tel := '0' || substr(v_tel, 3); end if;

  return query
  with cand as (
    select c.*,
      case
        when v_tel is not null and c.telephone_norm = v_tel then 1.0
        when v_q is not null and lower(c.id) = v_q then 1.0
        when v_digits is not null and length(v_digits) = 14 and c.siret = v_digits then 1.0
        when v_q is not null then greatest(
          similarity(lower(unaccent(c.raison_sociale)), v_q),
          word_similarity(v_q, lower(unaccent(c.raison_sociale || ' ' || coalesce(c.ville, '') || ' ' || coalesce(c.enseigne, '')))))
        else 0 end::double precision as sc,
      case
        when v_tel is not null and c.telephone_norm = v_tel then 'telephone'
        when v_q is not null and lower(c.id) = v_q then 'id'
        when v_digits is not null and length(v_digits) = 14 and c.siret = v_digits then 'siret'
        else 'nom' end as m
    from public.clients c
    where (p_site is null or c.site = p_site)
      and ((v_tel is not null and c.telephone_norm = v_tel)
        or (v_q is not null and (lower(c.id) = v_q
            or (v_digits is not null and length(v_digits) = 14 and c.siret = v_digits)
            or lower(unaccent(c.raison_sociale || ' ' || coalesce(c.ville, '') || ' ' || coalesce(c.enseigne, ''))) % v_q
            or v_q <% lower(unaccent(c.raison_sociale || ' ' || coalesce(c.ville, '') || ' ' || coalesce(c.enseigne, ''))))))
  )
  select cand.id, cand.site, cand.raison_sociale, cand.enseigne, cand.adresse, cand.code_postal, cand.ville, cand.telephone,
    cand.segment, (select count(*) from public.equipements e where e.client_id = cand.id), cand.sc, cand.m
  from cand order by cand.sc desc, cand.actif desc, cand.raison_sociale limit greatest(1, least(p_limit, 50));

  perform public.log_action(p_agent, 'find_client', 'client', null,
    jsonb_build_object('query', p_query, 'telephone', p_telephone, 'site', p_site), null);
end $$;

-- ───────── create_intervention ─────────
create or replace function public.create_intervention(
  p_client_id text, p_symptome text, p_equipement_id text default null, p_type text default 'depannage',
  p_priorite text default 'P2', p_canal text default 'voix', p_panne_predite text default null,
  p_confiance numeric default null, p_cree_par text default 'agent_vocal', p_appel_id uuid default null,
  p_notes text default null)
returns public.interventions
language plpgsql security definer set search_path = public as $$
declare
  v_client public.clients;
  v_eq text := null;
  v_id text;
  v_row public.interventions;
begin
  select * into v_client from public.clients where id = p_client_id;
  if not found then raise exception 'client inconnu: %', p_client_id using errcode = 'P0002'; end if;
  if p_equipement_id is not null then
    select e.id into v_eq from public.equipements e where e.id = p_equipement_id and e.client_id = p_client_id;
  end if;
  v_id := 'INT-' || case v_client.site when 'paris' then 'PAR' else 'LYO' end || '-'
    || to_char(now() at time zone 'Europe/Paris', 'YYMMDD') || '-' || lpad(nextval('public.intervention_seq')::text, 4, '0');

  insert into public.interventions (id, site, source_site, source_id, client_id, equipement_id, type, priorite, canal,
    symptome, date_demande, statut, panne_predite, confiance, cree_par, notes_dispatch, nb_equipements)
  values (v_id, v_client.site, 'app', v_id, p_client_id, v_eq, coalesce(p_type, 'depannage'), coalesce(p_priorite, 'P2'),
    p_canal, p_symptome, now(), 'a_planifier', p_panne_predite, p_confiance, coalesce(p_cree_par, 'agent_vocal'), p_notes, 1)
  returning * into v_row;

  if p_appel_id is not null then
    update public.appels set intervention_id = v_id, client_id = coalesce(client_id, p_client_id) where id = p_appel_id;
  end if;

  perform public.log_action(p_cree_par, 'create_intervention', 'intervention', v_id,
    jsonb_build_object('client_id', p_client_id, 'symptome', p_symptome, 'equipement_id', p_equipement_id,
      'equipement_retenu', v_eq, 'priorite', p_priorite, 'panne_predite', p_panne_predite, 'confiance', p_confiance),
    to_jsonb(v_row));
  return v_row;
end $$;

-- ───────── propose_slot ─────────
-- Technicien disponible le plus proche : même site, bonne spécialité (froid / cuisine), présent au planning
-- (ou jour ouvré si la date est hors du planning connu), créneau libre ; distance depuis l'intervention
-- précédente du technicien ce jour-là, sinon depuis l'agence.
create or replace function public.propose_slot(
  p_intervention_id text, p_date_debut date default null, p_jours int default 3, p_limit int default 3,
  p_agent text default 'agent_vocal')
returns table (technicien_id text, technicien_nom text, specialite text, date date, creneau text,
  distance_km numeric, charge_jour int, planning_connu boolean, score numeric)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_i record;
begin
  select i.id, i.site, i.priorite, c.lat, c.lng, e.famille
    into v_i
  from public.interventions i
  left join public.clients c on c.id = i.client_id
  left join public.equipements e on e.id = i.equipement_id
  where i.id = p_intervention_id;
  if not found then raise exception 'intervention inconnue: %', p_intervention_id using errcode = 'P0002'; end if;

  return query
  with jours as (
    select d::date as d, row_number() over (order by d) - 1 as off
    from generate_series(coalesce(p_date_debut, public.demo_today()),
                         coalesce(p_date_debut, public.demo_today()) + greatest(p_jours, 1) - 1, interval '1 day') d
  ),
  creneaux(c, ord, h) as (values ('08:00-10:00', 0, 8), ('10:00-12:00', 1, 10), ('13:30-15:30', 2, 13), ('15:30-17:30', 3, 15)),
  connu as (select distinct p.date from public.planning p where p.date in (select d from jours)),
  techs as (
    select t.id, t.prenom || ' ' || t.nom as nom, t.specialite, t.lat, t.lng
    from public.employes t
    where t.est_technicien and t.site = v_i.site and t.date_sortie is null
      and t.specialite in ('froid', 'cuisine')
      and (v_i.famille is null or t.specialite = v_i.famille)
  ),
  dispo as (
    select t.*, j.d, j.off, cr.c, cr.ord, (j.d in (select date from connu)) as pc
    from techs t cross join jours j cross join creneaux cr
    where (
        (j.d in (select date from connu) and exists (
          select 1 from public.planning p where p.date = j.d and p.technicien_id = t.id and p.statut = 'travail'))
        or (j.d not in (select date from connu) and extract(isodow from j.d) between 1 and 5))
      and not exists (
        select 1 from public.interventions x
        where x.technicien_id = t.id and x.date_prevue = j.d and x.creneau = cr.c
          and x.statut in ('a_planifier', 'planifiee', 'en_cours', 'en_attente_piece'))
  ),
  calc as (
    select d.*,
      public.distance_km(
        coalesce(prev.lat, d.lat), coalesce(prev.lng, d.lng), v_i.lat, v_i.lng) as dist,
      (select count(*)::int from public.interventions x where x.technicien_id = d.id and x.date_prevue = d.d
         and x.statut <> 'annulee') as charge
    from dispo d
    left join lateral (
      select c2.lat, c2.lng from public.interventions x
      join public.clients c2 on c2.id = x.client_id
      where x.technicien_id = d.id and x.date_prevue = d.d and x.creneau < d.c and x.statut <> 'annulee'
      order by x.creneau desc limit 1
    ) prev on true
  )
  select calc.id, calc.nom, calc.specialite, calc.d, calc.c,
    round(calc.dist::numeric, 1), calc.charge, calc.pc,
    round((calc.off * case when v_i.priorite = 'P1' then 200 else 60 end
      + calc.ord * case when v_i.priorite = 'P1' then 30 else 8 end
      + coalesce(calc.dist, 30) + calc.charge * 5)::numeric, 1) as sc
  from calc
  order by sc, calc.d, calc.c
  limit greatest(1, least(p_limit, 20));

  perform public.log_action(p_agent, 'propose_slot', 'intervention', p_intervention_id,
    jsonb_build_object('date_debut', p_date_debut, 'jours', p_jours), null);
end $$;

-- ───────── assign_tech ─────────
create or replace function public.assign_tech(
  p_intervention_id text, p_technicien_id text, p_date date, p_creneau text, p_par text default 'bureau')
returns public.interventions
language plpgsql security definer set search_path = public as $$
declare v_row public.interventions;
begin
  if exists (select 1 from public.interventions x where x.technicien_id = p_technicien_id and x.date_prevue = p_date
             and x.creneau = p_creneau and x.id <> p_intervention_id
             and x.statut in ('a_planifier', 'planifiee', 'en_cours', 'en_attente_piece')) then
    raise exception 'créneau déjà pris: % % %', p_technicien_id, p_date, p_creneau using errcode = 'P0001';
  end if;
  update public.interventions
     set technicien_id = p_technicien_id, date_prevue = p_date, creneau = p_creneau,
         statut = case when statut = 'a_planifier' then 'planifiee' else statut end
   where id = p_intervention_id
  returning * into v_row;
  if not found then raise exception 'intervention inconnue: %', p_intervention_id using errcode = 'P0002'; end if;
  perform public.log_action(p_par, 'assign_tech', 'intervention', p_intervention_id,
    jsonb_build_object('technicien_id', p_technicien_id, 'date', p_date, 'creneau', p_creneau), to_jsonb(v_row));
  return v_row;
end $$;

-- ───────── log_validation ─────────
create or replace function public.log_validation(
  p_objet_type text, p_objet_id text, p_decision text, p_duree_sec numeric default null,
  p_role text default null, p_user_id uuid default null, p_avant jsonb default null, p_apres jsonb default null,
  p_commentaire text default null, p_prediction_modele jsonb default null)
returns public.validations
language plpgsql security definer set search_path = public as $$
declare
  v_row public.validations;
  v_site text;
begin
  if p_objet_type = 'intervention' then
    select site into v_site from public.interventions where id = p_objet_id;
    if not found then raise exception 'intervention inconnue: %', p_objet_id using errcode = 'P0002'; end if;
    if p_decision in ('valide', 'modifie') then
      update public.interventions
         set validee_at = now(), validee_par = coalesce(p_role, 'bureau'),
             priorite = coalesce(p_apres ->> 'priorite', priorite),
             panne_predite = coalesce(p_apres ->> 'panne_predite', panne_predite)
       where id = p_objet_id;
    elsif p_decision = 'rejete' then
      update public.interventions set statut = 'annulee', validee_at = now(), validee_par = coalesce(p_role, 'bureau')
       where id = p_objet_id;
    end if;
  end if;

  insert into public.validations (objet_type, objet_id, decision, duree_sec, user_id, role, site, avant, apres,
    commentaire, prediction_modele)
  values (p_objet_type, p_objet_id, p_decision, p_duree_sec, p_user_id, p_role, v_site, p_avant, p_apres,
    p_commentaire, p_prediction_modele)
  returning * into v_row;

  perform public.log_action(coalesce(p_role, 'bureau'), 'log_validation', p_objet_type, p_objet_id,
    jsonb_build_object('decision', p_decision, 'duree_sec', p_duree_sec), to_jsonb(v_row));
  return v_row;
end $$;

-- ───────── write_report ─────────
create or replace function public.write_report(
  p_intervention_id text, p_panne_constatee text, p_code_panne text default null, p_resultat text default 'resolu',
  p_texte text default null, p_pieces jsonb default '[]'::jsonb, p_technicien_id text default null,
  p_dicte boolean default false, p_duree_min int default null)
returns public.rapports
language plpgsql security definer set search_path = public as $$
declare
  v_i public.interventions;
  v_r public.rapports;
begin
  select * into v_i from public.interventions where id = p_intervention_id;
  if not found then raise exception 'intervention inconnue: %', p_intervention_id using errcode = 'P0002'; end if;

  insert into public.rapports (intervention_id, technicien_id, panne_constatee, code_panne, resultat, pieces, texte, dicte, duree_min)
  values (p_intervention_id, coalesce(p_technicien_id, v_i.technicien_id), p_panne_constatee, p_code_panne, p_resultat,
    coalesce(p_pieces, '[]'::jsonb), p_texte, coalesce(p_dicte, false), p_duree_min)
  returning * into v_r;

  update public.interventions
     set statut = 'terminee', resultat = p_resultat, code_panne = coalesce(p_code_panne, code_panne),
         compte_rendu = coalesce(p_texte, p_panne_constatee), rapport = 'app',
         duree_min = coalesce(p_duree_min, duree_min), debut = coalesce(debut, now()),
         date_prevue = coalesce(date_prevue, (now() at time zone 'Europe/Paris')::date),
         technicien_id = coalesce(technicien_id, p_technicien_id)
   where id = p_intervention_id;

  -- couple « symptôme → vraie panne » pour le modèle de diagnostic
  if v_i.symptome is not null and p_code_panne is not null then
    insert into public.dataset_items (dataset, source_type, source_id, site, entree, label, features)
    values ('diagnostic', 'rapport', p_intervention_id, v_i.site, v_i.symptome, p_code_panne,
      jsonb_build_object('panne_predite', v_i.panne_predite, 'confiance', v_i.confiance, 'panne_constatee', p_panne_constatee));
  end if;

  perform public.log_action('terrain', 'write_report', 'intervention', p_intervention_id,
    jsonb_build_object('code_panne', p_code_panne, 'resultat', p_resultat, 'pieces', p_pieces), to_jsonb(v_r));
  return v_r;
end $$;

-- ───────── add_media ─────────
create or replace function public.add_media(
  p_intervention_id text, p_type text, p_storage_path text, p_duree_sec numeric default null,
  p_contexte jsonb default '{}'::jsonb, p_created_by text default 'terrain', p_bucket text default 'medias')
returns public.medias
language plpgsql security definer set search_path = public as $$
declare v_m public.medias;
begin
  if not exists (select 1 from public.interventions where id = p_intervention_id) then
    raise exception 'intervention inconnue: %', p_intervention_id using errcode = 'P0002';
  end if;
  insert into public.medias (intervention_id, type, storage_bucket, storage_path, duree_sec, contexte, created_by)
  values (p_intervention_id, p_type, coalesce(p_bucket, 'medias'), p_storage_path, p_duree_sec, coalesce(p_contexte, '{}'::jsonb), p_created_by)
  returning * into v_m;
  perform public.log_action(p_created_by, 'add_media', 'intervention', p_intervention_id,
    jsonb_build_object('type', p_type, 'path', p_storage_path), to_jsonb(v_m));
  return v_m;
end $$;

-- ───────── droits d'exécution ─────────
revoke execute on function public.log_action(text, text, text, text, jsonb, jsonb, boolean) from public, anon, authenticated;
grant execute on function
  public.find_client(text, text, text, int, text),
  public.create_intervention(text, text, text, text, text, text, text, numeric, text, uuid, text),
  public.propose_slot(text, date, int, int, text),
  public.assign_tech(text, text, date, text, text),
  public.log_validation(text, text, text, numeric, text, uuid, jsonb, jsonb, text, jsonb),
  public.write_report(text, text, text, text, text, jsonb, text, boolean, int),
  public.add_media(text, text, text, numeric, jsonb, text, text),
  public.demo_today(), public.distance_km(double precision, double precision, double precision, double precision)
to anon, authenticated;

-- ───────── storage ─────────
insert into storage.buckets (id, name, public) values ('medias', 'medias', true), ('models', 'models', true)
on conflict (id) do nothing;
drop policy if exists demo_upload_medias on storage.objects;
create policy demo_upload_medias on storage.objects for insert to anon, authenticated
  with check (bucket_id in ('medias', 'models'));
drop policy if exists demo_read_medias on storage.objects;
create policy demo_read_medias on storage.objects for select to anon, authenticated
  using (bucket_id in ('medias', 'models'));

-- ───────── comptes démo (choix du rôle en 1 clic côté app) ─────────
insert into public.users (nom, role, site, technicien_id, demo)
select 'Marion Kone (CEO)', 'ceo', null, null, true
where not exists (select 1 from public.users where demo and role = 'ceo');
insert into public.users (nom, role, site, technicien_id, demo)
select 'Bureau Paris', 'bureau_paris', 'paris', null, true
where not exists (select 1 from public.users where demo and role = 'bureau_paris');
insert into public.users (nom, role, site, technicien_id, demo)
select 'Bureau Lyon', 'bureau_lyon', 'lyon', null, true
where not exists (select 1 from public.users where demo and role = 'bureau_lyon');
-- un technicien démo par site : celui qui a le plus d'interventions planifiées le jour démo
insert into public.users (nom, role, site, technicien_id, demo)
select e.prenom || ' ' || e.nom || ' (technicien ' || s.site || ')', 'technicien', s.site, s.technicien_id, true
from (
  select distinct on (i.site) i.site, i.technicien_id
  from public.interventions i
  where i.date_prevue = public.demo_today() and i.technicien_id is not null
  group by i.site, i.technicien_id
  order by i.site, count(*) desc, i.technicien_id
) s join public.employes e on e.id = s.technicien_id
where not exists (select 1 from public.users u where u.demo and u.role = 'technicien' and u.site = s.site);

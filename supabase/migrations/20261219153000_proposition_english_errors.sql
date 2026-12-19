-- Frost : proposition de créneau stockée sur l'intervention (Kelvin propose, le bureau valide en 1 clic),
-- messages d'erreur des RPC en anglais (les codes SQLSTATE ne changent pas : P0002 introuvable, P0001 créneau pris, 22023 valeur invalide).

alter table public.interventions add column if not exists proposition jsonb;
comment on column public.interventions.proposition is
  'Proposition de créneau (Kelvin) : {technicien_id, technicien_nom, specialite, date, creneau, distance_km, score, planning_connu, alternatives[], propose_par, propose_le}';

-- ───────── messages d''erreur en anglais (mêmes signatures) ─────────
create or replace function public.create_intervention(
  p_client_id text, p_symptome text, p_equipement_id text default null, p_type text default 'depannage',
  p_priorite text default 'P2', p_canal text default 'voix', p_panne_predite text default null,
  p_confiance numeric default null, p_cree_par text default 'Kelvin', p_appel_id uuid default null,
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
  if not found then raise exception 'Unknown client: %', p_client_id using errcode = 'P0002'; end if;
  if p_equipement_id is not null then
    select e.id into v_eq from public.equipements e where e.id = p_equipement_id and e.client_id = p_client_id;
  end if;
  v_id := 'INT-' || case v_client.site when 'paris' then 'PAR' else 'LYO' end || '-'
    || to_char(now() at time zone 'Europe/Paris', 'YYMMDD') || '-' || lpad(nextval('public.intervention_seq')::text, 4, '0');

  insert into public.interventions (id, site, source_site, source_id, client_id, equipement_id, type, priorite, canal,
    symptome, date_demande, statut, panne_predite, confiance, cree_par, notes_dispatch, nb_equipements)
  values (v_id, v_client.site, 'app', v_id, p_client_id, v_eq, coalesce(p_type, 'depannage'), coalesce(p_priorite, 'P2'),
    p_canal, p_symptome, now(), 'a_planifier', p_panne_predite, p_confiance, coalesce(p_cree_par, 'Kelvin'), p_notes, 1)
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

create or replace function public.propose_slot(
  p_intervention_id text, p_date_debut date default null, p_jours int default 3, p_limit int default 3,
  p_agent text default 'Kelvin')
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
  if not found then raise exception 'Unknown intervention: %', p_intervention_id using errcode = 'P0002'; end if;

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

create or replace function public.assign_tech(
  p_intervention_id text, p_technicien_id text, p_date date, p_creneau text, p_par text default 'bureau')
returns public.interventions
language plpgsql security definer set search_path = public as $$
declare v_row public.interventions;
begin
  if exists (select 1 from public.interventions x where x.technicien_id = p_technicien_id and x.date_prevue = p_date
             and x.creneau = p_creneau and x.id <> p_intervention_id
             and x.statut in ('a_planifier', 'planifiee', 'en_cours', 'en_attente_piece')) then
    raise exception 'Slot already taken: % % %', p_technicien_id, p_date, p_creneau using errcode = 'P0001';
  end if;
  update public.interventions
     set technicien_id = p_technicien_id, date_prevue = p_date, creneau = p_creneau,
         statut = case when statut = 'a_planifier' then 'planifiee' else statut end
   where id = p_intervention_id
  returning * into v_row;
  if not found then raise exception 'Unknown intervention: %', p_intervention_id using errcode = 'P0002'; end if;
  perform public.log_action(p_par, 'assign_tech', 'intervention', p_intervention_id,
    jsonb_build_object('technicien_id', p_technicien_id, 'date', p_date, 'creneau', p_creneau), to_jsonb(v_row));
  return v_row;
end $$;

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
    if not found then raise exception 'Unknown intervention: %', p_objet_id using errcode = 'P0002'; end if;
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
  if not found then raise exception 'Unknown intervention: %', p_intervention_id using errcode = 'P0002'; end if;
  if p_resultat is not null and p_resultat not in ('resolu', 'piece_a_commander', 'non_resolu', 'devis_a_faire') then
    raise exception 'Invalid result: % (expected resolu, piece_a_commander, non_resolu or devis_a_faire)', p_resultat using errcode = '22023';
  end if;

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

  -- couple « symptôme → vraie panne » pour le modèle de diagnostic : textes anonymisés, jamais le brut
  if v_i.symptome is not null and p_code_panne is not null then
    insert into public.dataset_items (dataset, source_type, source_id, site, entree, label, texte_anonymise, features)
    values ('diagnostic', 'rapport', p_intervention_id, v_i.site, public.anonymize_text(v_i.symptome), p_code_panne,
      public.anonymize_text(coalesce(p_texte, p_panne_constatee)),
      jsonb_build_object('panne_predite', v_i.panne_predite, 'confiance', v_i.confiance, 'resultat', p_resultat,
        'type', v_i.type, 'priorite', v_i.priorite, 'canal', v_i.canal,
        'equipement_type', (select e.type from public.equipements e where e.id = v_i.equipement_id),
        'anonymise', true));
  end if;

  perform public.log_action('terrain', 'write_report', 'intervention', p_intervention_id,
    jsonb_build_object('code_panne', p_code_panne, 'resultat', p_resultat, 'pieces', p_pieces), to_jsonb(v_r));
  return v_r;
end $$;

create or replace function public.add_media(
  p_intervention_id text, p_type text, p_storage_path text, p_duree_sec numeric default null,
  p_contexte jsonb default '{}'::jsonb, p_created_by text default 'terrain', p_bucket text default 'medias')
returns public.medias
language plpgsql security definer set search_path = public as $$
declare v_m public.medias;
begin
  if not exists (select 1 from public.interventions where id = p_intervention_id) then
    raise exception 'Unknown intervention: %', p_intervention_id using errcode = 'P0002';
  end if;
  if p_type not in ('video', 'photo', 'audio') then
    raise exception 'Invalid media type: % (expected video, photo or audio)', p_type using errcode = '22023';
  end if;
  if coalesce(p_bucket, 'medias') = 'medias' and not exists (
      select 1 from storage.objects o where o.bucket_id = 'medias' and o.name = p_storage_path) then
    raise exception 'File not found in bucket medias: % (upload it first)', p_storage_path using errcode = 'P0002';
  end if;
  insert into public.medias (intervention_id, type, storage_bucket, storage_path, duree_sec, contexte, created_by)
  values (p_intervention_id, p_type, coalesce(p_bucket, 'medias'), p_storage_path, p_duree_sec, coalesce(p_contexte, '{}'::jsonb), p_created_by)
  returning * into v_m;
  perform public.log_action(p_created_by, 'add_media', 'intervention', p_intervention_id,
    jsonb_build_object('type', p_type, 'path', p_storage_path), to_jsonb(v_m));
  return v_m;
end $$;

-- ───────── propose_and_store : calcule les créneaux et stocke le meilleur sur l'intervention ─────────
create or replace function public.propose_and_store(
  p_intervention_id text, p_date_debut date default null, p_jours int default 3, p_agent text default 'Kelvin')
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_slots jsonb;
  v_prop jsonb;
begin
  if not exists (select 1 from public.interventions where id = p_intervention_id) then
    raise exception 'Unknown intervention: %', p_intervention_id using errcode = 'P0002';
  end if;
  select coalesce(jsonb_agg(to_jsonb(s) order by s.score, s.date, s.creneau), '[]'::jsonb) into v_slots
  from public.propose_slot(p_intervention_id, p_date_debut, p_jours, 3, p_agent) s;
  if jsonb_array_length(v_slots) = 0 then
    raise exception 'No available slot for intervention % in the next % days', p_intervention_id, p_jours using errcode = 'P0001';
  end if;
  v_prop := (v_slots -> 0) || jsonb_build_object(
    'alternatives', (select coalesce(jsonb_agg(e), '[]'::jsonb) from jsonb_array_elements(v_slots) with ordinality as t(e, n) where n > 1),
    'propose_par', p_agent, 'propose_le', now());
  update public.interventions set proposition = v_prop where id = p_intervention_id;
  perform public.log_action(p_agent, 'propose_and_store', 'intervention', p_intervention_id,
    jsonb_build_object('date_debut', p_date_debut, 'jours', p_jours), v_prop);
  return v_prop;
end $$;

-- ───────── accept_proposition : le bureau valide en 1 clic (ou modifie) ─────────
-- Affecte le technicien / créneau proposés (ou ceux passés en paramètre → décision « modifie »),
-- et enregistre la validation (donnée d'entraînement du modèle de validation).
create or replace function public.accept_proposition(
  p_intervention_id text, p_role text default 'bureau', p_duree_sec numeric default null, p_user_id uuid default null,
  p_technicien_id text default null, p_date date default null, p_creneau text default null)
returns public.interventions
language plpgsql security definer set search_path = public as $$
declare
  v_prop jsonb;
  v_tech text; v_date date; v_creneau text;
  v_modifie boolean;
  v_row public.interventions;
begin
  select proposition into v_prop from public.interventions where id = p_intervention_id;
  if not found then raise exception 'Unknown intervention: %', p_intervention_id using errcode = 'P0002'; end if;
  if v_prop is null and (p_technicien_id is null or p_date is null or p_creneau is null) then
    raise exception 'No stored proposal for intervention %: call propose_and_store first or pass technician, date and slot', p_intervention_id
      using errcode = '22023';
  end if;
  v_tech := coalesce(p_technicien_id, v_prop ->> 'technicien_id');
  v_date := coalesce(p_date, (v_prop ->> 'date')::date);
  v_creneau := coalesce(p_creneau, v_prop ->> 'creneau');
  v_modifie := v_prop is null or v_tech is distinct from v_prop ->> 'technicien_id'
    or v_date is distinct from (v_prop ->> 'date')::date or v_creneau is distinct from v_prop ->> 'creneau';

  v_row := public.assign_tech(p_intervention_id, v_tech, v_date, v_creneau, coalesce(p_role, 'bureau'));
  perform public.log_validation('intervention', p_intervention_id, case when v_modifie then 'modifie' else 'valide' end,
    p_duree_sec, coalesce(p_role, 'bureau'), p_user_id, v_prop,
    jsonb_build_object('technicien_id', v_tech, 'date', v_date, 'creneau', v_creneau), null, null);
  select * into v_row from public.interventions where id = p_intervention_id;
  return v_row;
end $$;

grant execute on function public.propose_and_store(text, date, int, text) to anon, authenticated;
grant execute on function public.accept_proposition(text, text, numeric, uuid, text, date, text) to anon, authenticated;

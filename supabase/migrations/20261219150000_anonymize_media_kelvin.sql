-- Frost : anonymisation à l'écriture du dataset, write_report durci, upload vidéo borné, agent vocal « Kelvin ».

-- ───────── anonymize_text : mêmes règles que packages/ml/anonymize.ts ─────────
-- e-mails → [EMAIL_n], téléphones FR → [TEL_n], adresses (n° + voie, CP + ville) → [ADRESSE_n],
-- civilité + nom, prénom courant (+ nom qui suit), NOM en capitales après « chez / c'est / je suis… » → [NOM_n].
-- En plus du TS : les noms et prénoms connus de la base (contacts clients, salariés) sont aussi remplacés.
create or replace function public.anonymize_text(p_text text) returns text
language plpgsql stable set search_path = public, extensions as $$
declare
  s text := p_text;
  m text[];
  n_email int := 0; n_tel int := 0; n_adr int := 0; n_nom int := 0;
  i int;
  w text;
  prenoms text[] := array['jean','pierre','paul','jacques','michel','philippe','alain','nicolas','thomas','julien','david','laurent',
    'marie','sophie','nathalie','isabelle','catherine','sandrine','julie','camille','claire','anne','christine',
    'karim','mohamed','ahmed','fatima','nadia','rachid','sami','yasmine','leila','mehdi','amine','sarah',
    'lucas','hugo','louis','emma','lea','chloe','manon','ines','antoine','maxime','kevin','romain','olivier',
    'francois','francoise','patrick','eric','stephane','sylvie','valerie','celine','aurelie','elodie','marc',
    'bruno','didier','christophe','frederic','sebastien','vincent','guillaume','benoit','arnaud','mathieu'];
  re_email text := '[A-Za-z0-9._%+-]+\s*(@|\(at\)|\[at\]| at )\s*[A-Za-z0-9.-]+\s*(\.|\(dot\)| dot )\s*[A-Za-z]{2,}';
  re_tel text := '((\+|00)\s?33\s?\(?0?\)?|\m0)\s?[1-9]([\s.-]?[0-9]{2}){4}\M';
  re_adr text := '\m[0-9]{1,4}\s?(bis|ter)?,?\s+(rue|av\.?|avenue|bd|boulevard|place|pl\.|all[ée]e|impasse|chemin|route|quai|cours|faubourg|fg|square|passage|villa|r\.)\s+((de|du|des|la|le|l''|d'')\s*)*[A-ZÀ-Ýa-zà-ÿ''-]+(\s+[A-ZÀ-Ý][A-Za-zà-ÿ''-]+)*(,?\s+[0-9]{5}(\s+[A-ZÀ-Ýa-zà-ÿ''-]+)?)?';
  re_cp text := '\m(75|69|92|93|94|91|77|78|95)[0-9]{3}\s+[A-ZÀ-Ý][A-Za-zà-ÿ''-]+';
  re_civ text := '\m(M\.|Mr|Mme|Mlle|Monsieur|Madame|Mademoiselle|Dr|Docteur|Me|Maître)\s+[A-ZÀ-Ý][A-Za-zà-ÿ''-]+(\s+[A-ZÀ-Ý][A-Za-zà-ÿ''-]+)?';
  re_trig text := '\m([Cc]hez|[Pp]art de|[Cc]''est|[Jj]e suis|[Aa]ppelle|[Rr]appeler|[Vv]oir|[Dd]emander)\s+([A-ZÀ-Ý]{2,}(\s+[A-ZÀ-Ý]{2,})?)\M';
begin
  if s is null or btrim(s) = '' then return s; end if;
  for i in 1..30 loop m := regexp_match(s, re_email, 'i'); exit when m is null;
    n_email := n_email + 1; s := replace(s, (regexp_match(s, '(' || re_email || ')', 'i'))[1], '[EMAIL_' || n_email || ']'); end loop;
  for i in 1..30 loop m := regexp_match(s, '(' || re_tel || ')'); exit when m is null;
    n_tel := n_tel + 1; s := replace(s, m[1], '[TEL_' || n_tel || ']'); end loop;
  for i in 1..30 loop m := regexp_match(s, '(' || re_adr || ')', 'i'); exit when m is null;
    n_adr := n_adr + 1; s := replace(s, m[1], '[ADRESSE_' || n_adr || ']'); end loop;
  for i in 1..30 loop m := regexp_match(s, '(' || re_cp || ')'); exit when m is null;
    n_adr := n_adr + 1; s := replace(s, m[1], '[ADRESSE_' || n_adr || ']'); end loop;
  for i in 1..30 loop m := regexp_match(s, '(' || re_civ || ')'); exit when m is null;
    n_nom := n_nom + 1; s := replace(s, m[1], '[NOM_' || n_nom || ']'); end loop;
  -- prénoms courants + noms connus de la base (salariés, contacts clients), avec le mot capitalisé qui suit
  for i in 1..30 loop
    select x.mot into w from (
      select (regexp_matches(s, '[A-ZÀ-Ý][a-zà-ÿ]+(?:-[A-ZÀ-Ý][a-zà-ÿ]+)?', 'g'))[1] as mot) x
    where lower(unaccent(split_part(x.mot, '-', 1))) = any (prenoms)
       or exists (select 1 from public.employes e where e.prenom = x.mot or e.nom = x.mot)
       or exists (select 1 from public.clients c where c.contact is not null and split_part(c.contact, ' ', 1) = x.mot)
    limit 1;
    exit when w is null;
    n_nom := n_nom + 1;
    m := regexp_match(s, '(\m' || w || '(\s+[A-ZÀ-Ý][A-ZÀ-Ýa-zà-ÿ''-]+)?)');
    s := replace(s, coalesce(m[1], w), '[NOM_' || n_nom || ']');
  end loop;
  for i in 1..30 loop m := regexp_match(s, re_trig); exit when m is null;
    n_nom := n_nom + 1; s := replace(s, m[1] || ' ' || m[2], m[1] || ' [NOM_' || n_nom || ']'); end loop;
  return s;
end $$;
grant execute on function public.anonymize_text(text) to anon, authenticated;

-- ───────── write_report : dataset anonymisé à l'écriture ─────────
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
  if p_resultat is not null and p_resultat not in ('resolu', 'piece_a_commander', 'non_resolu', 'devis_a_faire') then
    raise exception 'resultat invalide: % (resolu / piece_a_commander / non_resolu / devis_a_faire)', p_resultat using errcode = '22023';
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

-- ───────── add_media : type et chemin vérifiés ─────────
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
  if p_type not in ('video', 'photo', 'audio') then
    raise exception 'type invalide: % (video / photo / audio)', p_type using errcode = '22023';
  end if;
  if coalesce(p_bucket, 'medias') = 'medias' and not exists (
      select 1 from storage.objects o where o.bucket_id = 'medias' and o.name = p_storage_path) then
    raise exception 'fichier absent du bucket medias: % (uploader d''abord)', p_storage_path using errcode = 'P0002';
  end if;
  insert into public.medias (intervention_id, type, storage_bucket, storage_path, duree_sec, contexte, created_by)
  values (p_intervention_id, p_type, coalesce(p_bucket, 'medias'), p_storage_path, p_duree_sec, coalesce(p_contexte, '{}'::jsonb), p_created_by)
  returning * into v_m;
  perform public.log_action(p_created_by, 'add_media', 'intervention', p_intervention_id,
    jsonb_build_object('type', p_type, 'path', p_storage_path), to_jsonb(v_m));
  return v_m;
end $$;

-- ───────── upload anon borné ─────────
-- medias : vidéo / photo / audio, 50 Mo max (plafond du plan), chemin obligatoire interventions/<id>/<fichier>
update storage.buckets set file_size_limit = 52428800,
  allowed_mime_types = array['video/mp4','video/quicktime','video/webm','image/jpeg','image/png','image/heic','audio/mpeg','audio/mp4','audio/m4a','audio/x-m4a','audio/webm','audio/wav']
where id = 'medias';
update storage.buckets set file_size_limit = 20971520,
  allowed_mime_types = array['application/json','application/octet-stream']
where id = 'models';
drop policy if exists demo_upload_medias on storage.objects;
create policy demo_upload_medias on storage.objects for insert to anon, authenticated
  with check (
    (bucket_id = 'medias' and name like 'interventions/%'
       and exists (select 1 from public.interventions i where i.id = split_part(name, '/', 2)))
    or bucket_id = 'models');

-- ───────── l'assistant vocal s'appelle Kelvin ─────────
create or replace function public.find_client(
  p_query text default null, p_telephone text default null, p_site text default null,
  p_limit int default 5, p_agent text default 'Kelvin')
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
  if not found then raise exception 'client inconnu: %', p_client_id using errcode = 'P0002'; end if;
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

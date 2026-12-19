-- Cerveau Brévane / Frost : mémoire de l'entreprise interrogeable (PRODUCT §3 bis).
-- Textes anonymisés uniquement, lignes de test exclues. Paris + Lyon.
create extension if not exists vector;

insert into public.app_config (key, value)
values ('storage_public_base', 'https://pqyybhhtsnodylnabfqv.supabase.co/storage/v1/object/public/')
on conflict (key) do nothing;

-- Noms de personnes connus (salariés, prénoms des contacts clients) pour anonymize_text : table indexée (au lieu d'un
-- parcours de clients à chaque mot). « Paris » / « Lyon » et les libellés des textes du Cerveau ne sont jamais des noms.
create table if not exists public.anon_noms (mot text primary key);
alter table public.anon_noms enable row level security;
insert into public.anon_noms (mot)
select distinct m from (
  select prenom as m from public.employes union select nom from public.employes
  union select split_part(contact, ' ', 1) from public.clients where contact is not null
) x where m is not null and length(m) > 1 and m not in ('Paris', 'Lyon')
on conflict do nothing;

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
    where x.mot not in ('Paris', 'Lyon', 'Site', 'Symptôme', 'Panne', 'Code', 'Résultat', 'Équipement', 'Pièce', 'Pièces', 'Note', 'Compte', 'Rapport', 'Décision', 'Résumé', 'Transcription', 'Dictée', 'Durée', 'Contexte', 'Média', 'Avant', 'Après', 'Commentaire', 'Temps', 'Par')
      and (lower(unaccent(split_part(x.mot, '-', 1))) = any (prenoms)
       or exists (select 1 from public.anon_noms n where n.mot = x.mot))
    limit 1;
    exit when w is null;
    n_nom := n_nom + 1;
    m := regexp_match(s, '(\m' || w || '([ \t]+[A-ZÀ-Ý][A-ZÀ-Ýa-zà-ÿ''-]+)?)');
    s := replace(s, coalesce(m[1], w), '[NOM_' || n_nom || ']');
  end loop;
  for i in 1..30 loop m := regexp_match(s, re_trig); exit when m is null;
    n_nom := n_nom + 1; s := replace(s, m[1] || ' ' || m[2], m[1] || ' [NOM_' || n_nom || ']'); end loop;
  return s;
end $$;

-- ───────── index ─────────
create table if not exists public.brain_chunks (
  id uuid primary key default gen_random_uuid(),
  source_type text not null check (source_type in ('intervention', 'report', 'call', 'field_media', 'decision')),
  source_id text not null,
  chunk_index int not null default 0,
  site text,
  client_id text,
  equipement_id text,
  intervention_id text,
  date_source timestamptz,
  titre text,
  texte_anonymise text not null,
  metadata jsonb not null default '{}'::jsonb,
  embedding vector(1536),
  est_test boolean not null default false,
  created_at timestamptz not null default now(),
  unique (source_type, source_id, chunk_index)
);
create index if not exists brain_chunks_embedding_hnsw on public.brain_chunks using hnsw (embedding vector_cosine_ops);
create index if not exists brain_chunks_equipement_idx on public.brain_chunks(equipement_id);
create index if not exists brain_chunks_client_idx on public.brain_chunks(client_id);
create index if not exists brain_chunks_site_idx on public.brain_chunks(site);
create index if not exists brain_chunks_date_idx on public.brain_chunks(date_source);
create index if not exists brain_chunks_intervention_idx on public.brain_chunks(intervention_id);

-- lecture démo (textes anonymisés) ; écriture réservée à service_role (pas de politique d'écriture + privilèges retirés)
alter table public.brain_chunks enable row level security;
drop policy if exists demo_read on public.brain_chunks;
create policy demo_read on public.brain_chunks for select to anon, authenticated using (true);
revoke insert, update, delete, truncate on public.brain_chunks from anon, authenticated;

-- ───────── recherche vectorielle ─────────
create or replace function public.match_brain_chunks(
  p_embedding vector(1536), p_match_count int default 8, p_site text default null,
  p_equipement_id text default null, p_client_id text default null, p_include_tests boolean default false)
returns table (id uuid, source_type text, source_id text, chunk_index int, site text, client_id text, equipement_id text,
  intervention_id text, date_source timestamptz, titre text, texte_anonymise text, metadata jsonb, similarity double precision)
language sql stable set search_path = public, extensions set hnsw.iterative_scan = 'relaxed_order' as $$
  select b.id, b.source_type, b.source_id, b.chunk_index, b.site, b.client_id, b.equipement_id, b.intervention_id, b.date_source,
    b.titre, b.texte_anonymise, b.metadata, 1 - (b.embedding <=> p_embedding) as similarity
  from public.brain_chunks b
  where b.embedding is not null
    and (p_include_tests or not b.est_test)
    and (p_site is null or b.site = p_site)
    and (p_equipement_id is null or b.equipement_id = p_equipement_id)
    and (p_client_id is null or b.client_id = p_client_id)
  order by b.embedding <=> p_embedding
  limit greatest(1, least(coalesce(p_match_count, 8), 50))
$$;
grant execute on function public.match_brain_chunks(vector, int, text, text, text, boolean) to anon, authenticated;

-- ───────── sources à indexer ─────────
-- Texte brut d'une intervention (anonymisé plus bas) : symptôme, panne constatée / compte rendu, code, résultat, équipement.
create or replace view public.v_brain_interventions_raw with (security_invoker = true) as
select
  'intervention'::text as source_type, i.id as source_id, 0 as chunk_index, i.site, i.client_id, i.equipement_id, i.id as intervention_id,
  coalesce(i.debut, i.date_prevue::timestamptz, i.date_demande, i.created_at) as date_source,
  concat_ws(' — ', 'Intervention ' || i.id, i.type, coalesce(e.type, i.materiel_libre), c.raison_sociale,
    to_char(coalesce(i.debut, i.date_prevue::timestamptz, i.date_demande), 'YYYY-MM-DD')) as titre,
  concat_ws(E'\n',
    'Équipement : ' || concat_ws(' ', coalesce(e.type, i.materiel_libre), e.marque, e.modele),
    'Symptôme déclaré : ' || i.symptome,
    'Panne constatée / compte rendu : ' || i.compte_rendu,
    'Code panne : ' || i.code_panne,
    'Résultat : ' || i.resultat,
    'Pièce attendue : ' || i.piece_attendue,
    'Note de dispatch : ' || i.notes_dispatch) as texte_brut,
  jsonb_build_object('type', i.type, 'statut', i.statut, 'resultat', i.resultat, 'code_panne', i.code_panne, 'priorite', i.priorite,
    'technicien_id', i.technicien_id, 'equipement_type', coalesce(e.type, i.materiel_libre), 'rapport', i.rapport,
    'source_file', i.source_file, 'intervention_origine', i.intervention_origine) as metadata,
  i.source_site, i.est_test
from public.interventions i
left join public.equipements e on e.id = i.equipement_id
left join public.clients c on c.id = i.client_id
where coalesce(i.symptome, i.compte_rendu, i.notes_dispatch) is not null;

-- Historique importé : anonymisé une fois (≈ 54 000 textes) ; à rafraîchir après un ré-import (refresh_brain_sources()).
drop materialized view if exists public.mv_brain_sources_hist cascade;
create materialized view public.mv_brain_sources_hist as
select source_type, source_id, chunk_index, site, client_id, equipement_id, intervention_id, date_source, titre,
  public.anonymize_text(texte_brut) as texte_anonymise, metadata
from public.v_brain_interventions_raw where source_site <> 'app';
create unique index mv_brain_sources_hist_key on public.mv_brain_sources_hist(source_type, source_id, chunk_index);
create index mv_brain_sources_hist_site on public.mv_brain_sources_hist(site);
grant select on public.mv_brain_sources_hist to anon, authenticated;

create or replace view public.v_brain_sources with (security_invoker = true) as
-- interventions importées (Paris + Lyon + planning)
select source_type, source_id, chunk_index, site, client_id, equipement_id, intervention_id, date_source, titre, texte_anonymise, metadata
from public.mv_brain_sources_hist
union all
-- interventions créées par l'app (Kelvin, bureau), hors test
select source_type, source_id, chunk_index, site, client_id, equipement_id, intervention_id, date_source, titre,
  public.anonymize_text(texte_brut), metadata
from public.v_brain_interventions_raw where source_site = 'app' and not est_test
union all
-- rapports terrain
select 'report', r.id::text, 0, i.site, i.client_id, i.equipement_id, r.intervention_id, r.created_at,
  concat_ws(' — ', 'Rapport ' || r.intervention_id, coalesce(e.type, i.materiel_libre), to_char(r.created_at, 'YYYY-MM-DD')),
  public.anonymize_text(concat_ws(E'\n',
    'Équipement : ' || concat_ws(' ', coalesce(e.type, i.materiel_libre), e.marque, e.modele),
    'Symptôme déclaré : ' || i.symptome,
    'Panne constatée : ' || r.panne_constatee,
    'Compte rendu : ' || r.texte,
    'Code panne : ' || r.code_panne,
    'Résultat : ' || r.resultat,
    'Pièces : ' || nullif((select string_agg(concat_ws(' × ', x ->> 'ref', x ->> 'quantite'), ', ') from jsonb_array_elements(r.pieces) x), ''),
    case when r.dicte then 'Rapport dicté sur le terrain.' end)),
  jsonb_build_object('code_panne', r.code_panne, 'resultat', r.resultat, 'technicien_id', r.technicien_id, 'dicte', r.dicte,
    'facture_id', r.facture_id, 'equipement_type', coalesce(e.type, i.materiel_libre))
from public.rapports r
join public.interventions i on i.id = r.intervention_id
left join public.equipements e on e.id = i.equipement_id
where not r.est_test
union all
-- appels Kelvin (transcription ou résumé)
select 'call', a.id::text, 0, coalesce(i.site, c.site), coalesce(a.client_id, i.client_id), i.equipement_id, a.intervention_id, a.started_at,
  concat_ws(' — ', 'Appel ' || a.canal, c.raison_sociale, to_char(a.started_at, 'YYYY-MM-DD HH24:MI')),
  public.anonymize_text(concat_ws(E'\n', 'Résumé : ' || a.resume, 'Symptôme : ' || a.symptome, 'Transcription : ' || a.transcript)),
  jsonb_build_object('canal', a.canal, 'duree_sec', a.duree_sec)
from public.appels a
left join public.interventions i on i.id = a.intervention_id
left join public.clients c on c.id = coalesce(a.client_id, i.client_id)
where not a.est_test and coalesce(a.resume, a.transcript, a.symptome) is not null
union all
-- médias terrain (dictée + contexte joint par l'app)
select 'field_media', m.id::text, 0, i.site, i.client_id, i.equipement_id, m.intervention_id, m.created_at,
  concat_ws(' — ', case m.type when 'video' then 'Vidéo terrain' when 'photo' then 'Photo terrain' else 'Audio terrain' end,
    coalesce(e.type, i.materiel_libre), 'intervention ' || m.intervention_id, to_char(m.created_at, 'YYYY-MM-DD')),
  public.anonymize_text(concat_ws(E'\n',
    'Média ' || m.type || ' filmé sur ' || concat_ws(' ', coalesce(e.type, i.materiel_libre), e.marque, e.modele),
    'Dictée : ' || coalesce(m.contexte ->> 'dictee', m.contexte ->> 'transcription', m.contexte ->> 'transcript'),
    'Durée : ' || round(m.duree_sec) || ' s',
    'Contexte : ' || nullif((m.contexte - 'dictee' - 'transcription' - 'transcript')::text, '{}'))),
  jsonb_build_object('media_type', m.type, 'media_url', (select value from public.app_config where key = 'storage_public_base') || m.storage_bucket || '/' || m.storage_path,
    'storage_path', m.storage_path, 'duree_sec', m.duree_sec)
from public.medias m
join public.interventions i on i.id = m.intervention_id
left join public.equipements e on e.id = i.equipement_id
where not m.est_test
union all
-- décisions du bureau
select 'decision', v.id::text, 0, v.site,
  case v.objet_type when 'intervention' then i.client_id when 'devis' then d.client_id when 'facture' then f.client_id end,
  i.equipement_id, case when v.objet_type = 'intervention' then v.objet_id else f.intervention_id end, v.created_at,
  concat_ws(' — ', 'Décision du bureau', v.decision, v.objet_type || ' ' || v.objet_id, to_char(v.created_at, 'YYYY-MM-DD')),
  public.anonymize_text(concat_ws(E'\n',
    'Décision : ' || v.decision || ' (' || v.objet_type || ' ' || v.objet_id || ')',
    'Par : ' || v.role, 'Temps de décision : ' || round(v.duree_sec, 1) || ' s',
    'Avant : ' || v.avant::text, 'Après : ' || v.apres::text, 'Commentaire : ' || v.commentaire)),
  jsonb_build_object('objet_type', v.objet_type, 'objet_id', v.objet_id, 'decision', v.decision, 'duree_sec', v.duree_sec)
from public.validations v
left join public.interventions i on v.objet_type = 'intervention' and i.id = v.objet_id
left join public.devis d on v.objet_type = 'devis' and d.id = v.objet_id
left join public.factures f on v.objet_type = 'facture' and f.id = v.objet_id
where not v.est_test;

create or replace view public.v_brain_coverage with (security_invoker = true) as
with s as (
  select source_type, coalesce(site, '—') as site, count(*) as a_indexer from public.v_brain_sources group by 1, 2
),
b as (
  select source_type, coalesce(site, '—') as site, count(distinct (source_id, chunk_index)) filter (where embedding is not null) as indexes
  from public.brain_chunks where not est_test group by 1, 2
)
select coalesce(s.source_type, b.source_type) as source_type, coalesce(s.site, b.site) as site,
  coalesce(s.a_indexer, 0) as a_indexer, coalesce(b.indexes, 0) as indexes,
  round(coalesce(b.indexes, 0)::numeric / nullif(s.a_indexer, 0), 4) as couverture
from s full join b on b.source_type = s.source_type and b.site = s.site;

create or replace function public.refresh_brain_sources() returns void language sql security definer set search_path = public as $$
  refresh materialized view concurrently public.mv_brain_sources_hist
$$;
revoke execute on function public.refresh_brain_sources() from public, anon, authenticated;

-- ───────── context_for : ce qu'on sait de la machine avant d'y aller (SQL direct) ─────────
create or replace function public.context_for(p_intervention_id text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  v_i public.interventions;
  v_ref timestamptz;
  v_scope text;
  v_last public.interventions;
  v_nb int;
  v_last_code text; v_last_code_date date;
  v_medias jsonb;
  v_base text;
begin
  select * into v_i from public.interventions where id = p_intervention_id;
  if not found then raise exception 'Unknown intervention: %', p_intervention_id using errcode = 'P0002'; end if;
  v_ref := coalesce(v_i.debut, v_i.date_prevue::timestamptz + interval '1 day' - interval '1 second', now());
  v_scope := case when v_i.equipement_id is not null then 'equipement' else 'client' end;
  select value into v_base from public.app_config where key = 'storage_public_base';

  -- interventions passées sur la même machine (sinon le même client), terminées, avant celle-ci ; tests seulement si celle-ci en est un
  select count(*) into v_nb from public.interventions h
  where h.id <> v_i.id and h.statut = 'terminee'
    and (case v_scope when 'equipement' then h.equipement_id = v_i.equipement_id else h.client_id = v_i.client_id end)
    and coalesce(h.debut, h.date_prevue::timestamptz) < v_ref and (v_i.est_test or not h.est_test);

  select h.* into v_last from public.interventions h
  where h.id <> v_i.id and h.statut = 'terminee'
    and (case v_scope when 'equipement' then h.equipement_id = v_i.equipement_id else h.client_id = v_i.client_id end)
    and coalesce(h.debut, h.date_prevue::timestamptz) < v_ref and (v_i.est_test or not h.est_test)
  order by coalesce(h.debut, h.date_prevue::timestamptz) desc limit 1;

  select h.code_panne, coalesce(h.debut::date, h.date_prevue) into v_last_code, v_last_code_date from public.interventions h
  where h.id <> v_i.id and h.statut = 'terminee' and h.code_panne is not null
    and (case v_scope when 'equipement' then h.equipement_id = v_i.equipement_id else h.client_id = v_i.client_id end)
    and coalesce(h.debut, h.date_prevue::timestamptz) < v_ref and (v_i.est_test or not h.est_test)
  order by coalesce(h.debut, h.date_prevue::timestamptz) desc limit 1;

  if v_last.id is not null then
    select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'type', m.type, 'url', v_base || m.storage_bucket || '/' || m.storage_path,
      'duree_sec', m.duree_sec, 'created_at', m.created_at) order by m.created_at), '[]'::jsonb)
    into v_medias from public.medias m where m.intervention_id = v_last.id and (v_i.est_test or not m.est_test);
  end if;

  return jsonb_build_object(
    'intervention_id', v_i.id, 'scope', v_scope, 'equipement_id', v_i.equipement_id, 'client_id', v_i.client_id,
    'equipement', (select jsonb_build_object('type', e.type, 'marque', e.marque, 'modele', e.modele, 'date_mise_en_service', e.date_mise_en_service,
                     'fluide', e.fluide, 'contrat_id', e.contrat_id) from public.equipements e where e.id = v_i.equipement_id),
    'nb_interventions_passees', v_nb,
    'derniere_panne', case when v_last_code is not null then jsonb_build_object('code_panne', v_last_code, 'date', v_last_code_date) end,
    'last_intervention', case when v_last.id is null then null else jsonb_build_object(
      'id', v_last.id, 'date', coalesce(v_last.debut::date, v_last.date_prevue), 'type', v_last.type, 'site', v_last.site,
      'symptome', public.anonymize_text(v_last.symptome),
      'panne_constatee', public.anonymize_text(coalesce((select r.panne_constatee from public.rapports r where r.intervention_id = v_last.id
                                                           order by r.created_at desc limit 1), v_last.compte_rendu)),
      'compte_rendu', public.anonymize_text(v_last.compte_rendu),
      'code_panne', v_last.code_panne, 'resultat', v_last.resultat,
      'technicien_id', v_last.technicien_id,
      'technicien_nom', (select t.prenom || ' ' || t.nom from public.employes t where t.id = v_last.technicien_id),
      'tech_initiales', v_last.tech_initiales,
      'medias', coalesce(v_medias, '[]'::jsonb)) end);
end $$;
grant execute on function public.context_for(text) to anon, authenticated;

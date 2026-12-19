-- Facture brouillon créée par write_report, validée par le bureau (log_validation objet_type = 'facture').
-- Tarifs et règles de contrat lus dans des tables sourcées sur les documents du cas (aucune constante dans les fonctions).

-- ───────── grille tarifaire (data/documents/grille_tarifaire_2026.md) ─────────
create table if not exists public.tarifs (
  site text not null references public.sites(id),
  cle text not null,
  valeur numeric not null,
  unite text,
  libelle text,
  source text not null,
  primary key (site, cle)
);
alter table public.tarifs enable row level security;
drop policy if exists demo_read on public.tarifs;
create policy demo_read on public.tarifs for select to anon, authenticated using (true);
insert into public.tarifs (site, cle, valeur, unite, libelle, source) values
  ('paris', 'deplacement', 79, '€ HT', 'Travel (flat fee)', 'data/documents/grille_tarifaire_2026.md, ligne 7'),
  ('lyon',  'deplacement', 69, '€ HT', 'Travel (flat fee)', 'data/documents/grille_tarifaire_2026.md, ligne 7'),
  ('paris', 'main_oeuvre_heure', 92, '€ HT / h', 'Labour', 'data/documents/grille_tarifaire_2026.md, ligne 8'),
  ('lyon',  'main_oeuvre_heure', 86, '€ HT / h', 'Labour', 'data/documents/grille_tarifaire_2026.md, ligne 8'),
  ('paris', 'controle_etancheite', 145, '€ HT', 'Regulatory leak check (flat fee)', 'data/documents/grille_tarifaire_2026.md, ligne 9'),
  ('lyon',  'controle_etancheite', 135, '€ HT', 'Regulatory leak check (flat fee)', 'data/documents/grille_tarifaire_2026.md, ligne 9'),
  ('paris', 'main_oeuvre_pas_min', 30, 'min', 'Labour billed per started half-hour', 'data/documents/grille_tarifaire_2026.md, ligne 12'),
  ('lyon',  'main_oeuvre_pas_min', 30, 'min', 'Labour billed per started half-hour', 'data/documents/grille_tarifaire_2026.md, ligne 12'),
  ('paris', 'main_oeuvre_minimum_min', 60, 'min', 'One hour minimum', 'data/documents/grille_tarifaire_2026.md, ligne 12'),
  ('lyon',  'main_oeuvre_minimum_min', 60, 'min', 'One hour minimum', 'data/documents/grille_tarifaire_2026.md, ligne 12'),
  ('paris', 'tva_taux', 0.20, 'ratio', 'VAT 20 %', 'finance/factures_idf_sage.csv : tva / montant_ht = 0,2000 sur toutes les factures'),
  ('lyon',  'tva_taux', 0.20, 'ratio', 'VAT 20 %', 'finance/factures_idf_sage.csv : tva / montant_ht = 0,2000 (Lyon : TTC / HT = 1,2)'),
  ('paris', 'echeance_jours', 30, 'jours', 'Payment due in 30 days', 'finance/factures_idf_sage.csv : médiane et mode de date_echeance − date_facture = 30 j (factures d''intervention)'),
  ('lyon',  'echeance_jours', 30, 'jours', 'Payment due in 30 days', 'finance/factures_lyon_ebp.csv : médiane et mode Echéance − Date = 30 j (factures d''intervention)')
on conflict (site, cle) do update set valeur = excluded.valeur, unite = excluded.unite, libelle = excluded.libelle, source = excluded.source;
-- Pièces : prix de vente du catalogue (pieces.prix_vente_ht) — grille_tarifaire_2026.md, ligne 13.

-- ───────── couverture des contrats (data/documents/conditions_contrats_2026.md) ─────────
create table if not exists public.couverture_contrat (
  formule text primary key,
  deplacement_inclus boolean not null,
  main_oeuvre_incluse boolean not null,
  pieces_incluses boolean not null,
  controle_etancheite_inclus boolean not null,
  source text not null
);
alter table public.couverture_contrat enable row level security;
drop policy if exists demo_read on public.couverture_contrat;
create policy demo_read on public.couverture_contrat for select to anon, authenticated using (true);
insert into public.couverture_contrat values
  ('Essentiel', true, false, false, true, 'data/documents/conditions_contrats_2026.md, lignes 11-15'),
  ('Confort',   true, true,  false, true, 'data/documents/conditions_contrats_2026.md, lignes 11-15'),
  ('Premium',   true, true,  true,  true, 'data/documents/conditions_contrats_2026.md, lignes 11-15')
on conflict (formule) do update set deplacement_inclus = excluded.deplacement_inclus, main_oeuvre_incluse = excluded.main_oeuvre_incluse,
  pieces_incluses = excluded.pieces_incluses, controle_etancheite_inclus = excluded.controle_etancheite_inclus, source = excluded.source;
-- Revisites (lignes 20-23) : déplacement jamais refacturé ; main-d'œuvre du retour facturée seulement hors contrat ; pièces selon la formule.
-- Périmètre (ligne 40) : le contrat couvre les équipements rattachés au contrat dans le fichier parc (contrat_id).

create or replace function public.tarif(p_site text, p_cle text) returns numeric
language plpgsql stable set search_path = public as $$
declare v numeric;
begin
  select valeur into v from public.tarifs where site = p_site and cle = p_cle;
  if v is null then raise exception 'Missing tariff % for site %', p_cle, p_site using errcode = 'P0002'; end if;
  return v;
end $$;

-- ───────── factures : statut, lignes, méthode ─────────
alter table public.factures add column if not exists statut text not null default 'emise';   -- brouillon / emise / annulee
alter table public.factures add column if not exists source text not null default 'import';  -- import / app
alter table public.factures add column if not exists lignes jsonb;
alter table public.factures add column if not exists methode text;
alter table public.factures add column if not exists valide_at timestamptz;
alter table public.factures add column if not exists valide_par text;
alter table public.factures add column if not exists est_test boolean not null default false;
create index if not exists factures_statut_idx on public.factures(statut) where statut <> 'emise';
alter table public.rapports add column if not exists facture_id text;
create sequence if not exists public.facture_seq start 1;
drop trigger if exists factures_est_test on public.factures;
create trigger factures_est_test before insert on public.factures for each row
  when (new.source = 'app') execute function public.trg_child_est_test();
do $$ begin
  alter publication supabase_realtime add table public.factures;
exception when duplicate_object then null; end $$;

-- ───────── draft_invoice : calcule la facture brouillon d'une intervention terminée ─────────
create or replace function public.draft_invoice(p_intervention_id text) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_i public.interventions;
  v_d date;
  v_formule text;
  v_contrat text;
  v_cov public.couverture_contrat;
  v_lignes jsonb := '[]'::jsonb;
  v_ht numeric := 0;
  v_min int; v_fact_min int; v_mo numeric;
  v_pieces numeric := 0;
  v_id text;
  v_meth text;
  p record;
begin
  select * into v_i from public.interventions where id = p_intervention_id;
  if not found then raise exception 'Unknown intervention: %', p_intervention_id using errcode = 'P0002'; end if;
  if v_i.type in ('visite_devis', 'preventive', 'installation') then return null; end if;  -- visite avant devis offerte (grille ligne 10) ; préventive = contrat ; installation = devis
  if exists (select 1 from public.factures where intervention_id = p_intervention_id and statut <> 'annulee') then return null; end if;
  v_d := coalesce(v_i.debut::date, v_i.date_prevue, (now() at time zone 'Europe/Paris')::date);

  -- contrat : celui de l'équipement dans le parc, en vigueur à la date (règle du périmètre, conditions_contrats_2026.md ligne 40)
  select c.id, c.formule into v_contrat, v_formule
  from public.equipements e join public.contrats c on c.id = e.contrat_id
  where e.id = v_i.equipement_id and c.date_debut <= v_d and (c.date_fin is null or c.date_fin >= v_d) and c.statut <> 'résilié';
  if v_formule is not null then select * into v_cov from public.couverture_contrat where formule = v_formule; end if;
  v_meth := case
    when v_i.equipement_id is null then 'Out of contract: equipment not identified, contract cannot be checked (billed at the 2026 tariff).'
    when v_formule is null then 'Out of contract: no contract in force for this equipment on ' || v_d || ' (parc + contrats).'
    else 'Contract ' || v_contrat || ' (' || v_formule || ') in force on ' || v_d || ': coverage from conditions_contrats_2026.md.' end
    || case when v_i.type = 'revisite' then ' Return visit: travel never re-billed.' else '' end;

  if v_i.type = 'controle_etancheite' then
    if coalesce(v_cov.controle_etancheite_inclus, false) then
      v_lignes := v_lignes || jsonb_build_object('code', 'controle_etancheite', 'label', 'Regulatory leak check', 'quantite', 1, 'prix_unitaire_ht', 0, 'montant_ht', 0, 'note', 'Included in contract');
    else
      v_lignes := v_lignes || jsonb_build_object('code', 'controle_etancheite', 'label', 'Regulatory leak check (flat fee)', 'quantite', 1,
        'prix_unitaire_ht', public.tarif(v_i.site, 'controle_etancheite'), 'montant_ht', public.tarif(v_i.site, 'controle_etancheite'));
      v_ht := v_ht + public.tarif(v_i.site, 'controle_etancheite');
    end if;
  else
    -- déplacement
    if v_i.type = 'revisite' or coalesce(v_cov.deplacement_inclus, false) then
      v_lignes := v_lignes || jsonb_build_object('code', 'deplacement', 'label', 'Travel', 'quantite', 1, 'prix_unitaire_ht', 0, 'montant_ht', 0,
        'note', case when v_i.type = 'revisite' then 'Return visit: travel not re-billed' else 'Included in contract' end);
    else
      v_lignes := v_lignes || jsonb_build_object('code', 'deplacement', 'label', 'Travel (flat fee)', 'quantite', 1,
        'prix_unitaire_ht', public.tarif(v_i.site, 'deplacement'), 'montant_ht', public.tarif(v_i.site, 'deplacement'));
      v_ht := v_ht + public.tarif(v_i.site, 'deplacement');
    end if;
    -- main-d'œuvre : demi-heure entamée, 1 h minimum
    v_min := coalesce(v_i.duree_min, 0);
    v_fact_min := greatest(public.tarif(v_i.site, 'main_oeuvre_minimum_min')::int,
      (ceil(v_min / public.tarif(v_i.site, 'main_oeuvre_pas_min')) * public.tarif(v_i.site, 'main_oeuvre_pas_min'))::int);
    if coalesce(v_cov.main_oeuvre_incluse, false) or (v_i.type = 'revisite' and v_formule is not null) then
      v_lignes := v_lignes || jsonb_build_object('code', 'main_oeuvre', 'label', 'Labour', 'quantite', round(v_fact_min / 60.0, 2), 'unite', 'h',
        'prix_unitaire_ht', 0, 'montant_ht', 0, 'note', 'Included in contract', 'minutes_sur_site', v_min);
    else
      v_mo := round(v_fact_min / 60.0 * public.tarif(v_i.site, 'main_oeuvre_heure'), 2);
      v_lignes := v_lignes || jsonb_build_object('code', 'main_oeuvre', 'label', 'Labour', 'quantite', round(v_fact_min / 60.0, 2), 'unite', 'h',
        'prix_unitaire_ht', public.tarif(v_i.site, 'main_oeuvre_heure'), 'montant_ht', v_mo, 'minutes_sur_site', v_min,
        'note', v_min || ' min on site, billed per started half-hour, 1 h minimum');
      v_ht := v_ht + v_mo;
    end if;
  end if;
  -- pièces posées : prix de vente du catalogue
  for p in select pu.ref_piece, pu.quantite, pc.libelle, pc.prix_vente_ht
           from public.pieces_utilisees pu left join public.pieces pc on pc.ref = pu.ref_piece
           where pu.intervention_id = p_intervention_id loop
    if coalesce(v_cov.pieces_incluses, false) or p.prix_vente_ht is null then
      v_lignes := v_lignes || jsonb_build_object('code', 'piece', 'ref', p.ref_piece, 'label', coalesce(p.libelle, p.ref_piece), 'quantite', p.quantite,
        'prix_unitaire_ht', 0, 'montant_ht', 0, 'note', case when p.prix_vente_ht is null then 'Part not in catalogue: price to set' else 'Included in contract' end);
    else
      v_lignes := v_lignes || jsonb_build_object('code', 'piece', 'ref', p.ref_piece, 'label', p.libelle, 'quantite', p.quantite,
        'prix_unitaire_ht', p.prix_vente_ht, 'montant_ht', round(p.quantite * p.prix_vente_ht, 2));
      v_ht := v_ht + round(p.quantite * p.prix_vente_ht, 2);
    end if;
  end loop;

  if v_ht <= 0 then return null; end if;  -- entièrement couvert par le contrat : rien à facturer

  v_id := 'FB-' || case v_i.site when 'paris' then 'PAR' else 'LYO' end || '-'
    || to_char(now() at time zone 'Europe/Paris', 'YYMMDD') || '-' || lpad(nextval('public.facture_seq')::text, 4, '0');
  insert into public.factures (id, site, source_site, source_id, client_id, nature, intervention_id, contrat_id, montant_ht, tva, montant_ttc,
    date_facture, date_echeance, statut, source, lignes, methode)
  values (v_id, v_i.site, 'app', v_id, v_i.client_id, 'intervention', p_intervention_id, v_contrat, v_ht,
    round(v_ht * public.tarif(v_i.site, 'tva_taux'), 2), round(v_ht * (1 + public.tarif(v_i.site, 'tva_taux')), 2),
    null, null, 'brouillon', 'app', v_lignes, v_meth);
  perform public.log_action('terrain', 'draft_invoice', 'intervention', p_intervention_id,
    jsonb_build_object('facture_id', v_id), jsonb_build_object('montant_ht', v_ht, 'lignes', v_lignes, 'methode', v_meth));
  return v_id;
end $$;
revoke execute on function public.draft_invoice(text) from public, anon, authenticated;

create or replace function public.write_report(
  p_intervention_id text, p_panne_constatee text, p_code_panne text default null, p_resultat text default 'resolu',
  p_texte text default null, p_pieces jsonb default '[]'::jsonb, p_technicien_id text default null,
  p_dicte boolean default false, p_duree_min int default null)
returns public.rapports
language plpgsql security definer set search_path = public as $$
declare
  v_i public.interventions;
  v_r public.rapports;
  v_fid text;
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

  -- pièces posées → pieces_utilisees (coût au prix d'achat dans le cockpit)
  insert into public.pieces_utilisees (intervention_id, ref_piece, quantite, origine, source)
  select p_intervention_id, x ->> 'ref', coalesce((x ->> 'quantite')::numeric, 1), coalesce(x ->> 'origine', 'vehicule'), 'app'
  from jsonb_array_elements(case when jsonb_typeof(p_pieces) = 'array' then p_pieces else '[]'::jsonb end) x
  where x ->> 'ref' is not null;

  update public.interventions
     set statut = 'terminee', resultat = p_resultat, code_panne = coalesce(p_code_panne, code_panne),
         compte_rendu = coalesce(p_texte, p_panne_constatee), rapport = 'app',
         duree_min = coalesce(p_duree_min, duree_min), debut = coalesce(debut, now()),
         date_prevue = coalesce(date_prevue, (now() at time zone 'Europe/Paris')::date),
         technicien_id = coalesce(technicien_id, p_technicien_id)
   where id = p_intervention_id;

  -- facture brouillon (grille tarifaire + conditions de contrat du cas), à valider par le bureau
  v_fid := public.draft_invoice(p_intervention_id);
  if v_fid is not null then
    update public.rapports set facture_id = v_fid where id = v_r.id returning * into v_r;
  end if;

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

  if p_objet_type = 'devis' then
    select site into v_site from public.devis where id = p_objet_id;
    if not found then raise exception 'Unknown quote: %', p_objet_id using errcode = 'P0002'; end if;
    if p_decision in ('valide', 'modifie') then
      -- le bureau valide (ou corrige) le devis rédigé → il part chez le client
      update public.devis
         set montant_ht = coalesce((p_apres ->> 'montant_ht')::numeric, montant_ht),
             statut = case when statut = 'a_envoyer' then 'en_attente' else statut end,
             date_envoi = coalesce(date_envoi, (now() at time zone 'Europe/Paris')::date),
             valide_at = now(), valide_par = coalesce(p_role, 'bureau')
       where id = p_objet_id;
    elsif p_decision = 'rejete' then
      update public.devis set statut = 'annule', valide_at = now(), valide_par = coalesce(p_role, 'bureau') where id = p_objet_id;
    end if;
  end if;

  if p_objet_type = 'facture' then
    select site into v_site from public.factures where id = p_objet_id;
    if not found then raise exception 'Unknown invoice: %', p_objet_id using errcode = 'P0002'; end if;
    if p_decision in ('valide', 'modifie') then
      if not exists (select 1 from public.factures where id = p_objet_id and statut = 'brouillon') then
        raise exception 'Invoice % is not a draft', p_objet_id using errcode = '22023';
      end if;
      -- émission : montant éventuellement corrigé, date du jour, échéance + délai lu dans tarifs
      update public.factures f
         set montant_ht = coalesce((p_apres ->> 'montant_ht')::numeric, f.montant_ht),
             tva = round(coalesce((p_apres ->> 'montant_ht')::numeric, f.montant_ht) * public.tarif(f.site, 'tva_taux'), 2),
             montant_ttc = round(coalesce((p_apres ->> 'montant_ht')::numeric, f.montant_ht) * (1 + public.tarif(f.site, 'tva_taux')), 2),
             statut = 'emise',
             date_facture = (now() at time zone 'Europe/Paris')::date,
             date_echeance = (now() at time zone 'Europe/Paris')::date + public.tarif(f.site, 'echeance_jours')::int,
             valide_at = now(), valide_par = coalesce(p_role, 'bureau')
       where f.id = p_objet_id;
    elsif p_decision = 'rejete' then
      update public.factures set statut = 'annulee', valide_at = now(), valide_par = coalesce(p_role, 'bureau') where id = p_objet_id;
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

create or replace function public.purge_tests() returns table (table_name text, lignes_supprimees bigint)
language plpgsql security definer set search_path = public as $$
declare n bigint;
begin
  delete from public.dataset_items where est_test or (source_type in ('rapport','intervention') and source_id in (select id from public.interventions where est_test));
  get diagnostics n = row_count; table_name := 'dataset_items'; lignes_supprimees := n; return next;
  delete from public.validations where est_test or (objet_type = 'intervention' and objet_id in (select id from public.interventions where est_test));
  get diagnostics n = row_count; table_name := 'validations'; lignes_supprimees := n; return next;
  delete from public.medias where est_test or intervention_id in (select id from public.interventions where est_test);
  get diagnostics n = row_count; table_name := 'medias'; lignes_supprimees := n; return next;
  delete from public.rapports where est_test or intervention_id in (select id from public.interventions where est_test);
  get diagnostics n = row_count; table_name := 'rapports'; lignes_supprimees := n; return next;
  delete from public.messages where est_test or intervention_id in (select id from public.interventions where est_test);
  get diagnostics n = row_count; table_name := 'messages'; lignes_supprimees := n; return next;
  delete from public.appels where est_test or intervention_id in (select id from public.interventions where est_test);
  get diagnostics n = row_count; table_name := 'appels'; lignes_supprimees := n; return next;
  delete from public.agent_actions where est_test or (objet_type = 'intervention' and objet_id in (select id from public.interventions where est_test));
  get diagnostics n = row_count; table_name := 'agent_actions'; lignes_supprimees := n; return next;
  delete from public.factures where source = 'app' and (est_test or intervention_id in (select id from public.interventions where est_test));
  get diagnostics n = row_count; table_name := 'factures'; lignes_supprimees := n; return next;
  delete from public.pieces_utilisees where source = 'app' and intervention_id in (select id from public.interventions where est_test);
  get diagnostics n = row_count; table_name := 'pieces_utilisees'; lignes_supprimees := n; return next;
  delete from public.interventions where est_test and source_site = 'app';
  get diagnostics n = row_count; table_name := 'interventions'; lignes_supprimees := n; return next;
end $$;
revoke execute on function public.purge_tests() from public, anon, authenticated;

-- ───────── cockpit : seules les factures émises (hors test) comptent dans le CA ─────────
create or replace view public.v_interventions_finance_live with (security_invoker = true) as
with base as (
  select i.*,
    coalesce(i.debut::date, i.date_prevue) as date_intervention,
    e.contrat_id as eq_contrat_id,
    (coalesce(e.contrat_id, i.contrat_id) is not null
      or (i.equipement_id is null and exists (
        select 1 from public.contrats c where c.client_id = i.client_id
          and c.date_debut <= coalesce(i.debut::date, i.date_prevue)
          and (c.date_fin is null or c.date_fin >= coalesce(i.debut::date, i.date_prevue))))) as sous_contrat
  from public.interventions i
  left join public.equipements e on e.id = i.equipement_id
  where i.statut not in ('a_planifier', 'planifiee', 'en_attente_piece') or i.source_site = 'app'
),
fac as (
  select intervention_id, sum(montant_ht) as ca_ht, count(*) as nb_factures, min(date_facture) as date_facture,
    sum(montant_ht) filter (where date_reglement is null) as impaye_ht
  from public.factures where intervention_id is not null and statut = 'emise' and not est_test group by intervention_id
),
pcs as (
  select pu.intervention_id, sum(pu.quantite * coalesce(p.prix_achat_ht, 0)) as cout_pieces, sum(pu.quantite) as nb_pieces
  from public.pieces_utilisees pu left join public.pieces p on p.ref = pu.ref_piece group by pu.intervention_id
)
select
  b.id, b.site, b.source_site, b.client_id, b.equipement_id, b.technicien_id, b.type, b.priorite, b.canal, b.statut, b.resultat,
  coalesce(b.code_panne, case when b.site = 'lyon' and b.source_site = 'lyon' then 'non codé (Lyon)' else 'non codé' end) as code_panne,
  b.rapport, b.date_demande, b.date_intervention, date_trunc('month', b.date_intervention)::date as mois,
  b.sous_contrat,
  (b.statut in ('terminee', 'client_absent') and b.type in ('depannage', 'revisite', 'controle_etancheite') and not b.sous_contrat) as facturable_attendu,
  b.duree_min,
  coalesce(b.trajet_min, case when b.site = 'lyon' and b.statut <> 'annulee' then 48 end) as trajet_min,
  (b.trajet_min is null and b.site = 'lyon' and b.statut <> 'annulee') as trajet_impute,
  round((coalesce(b.duree_min, 0) + coalesce(b.trajet_min, case when b.site = 'lyon' and b.statut <> 'annulee' then 48 else 0 end)) / 60.0, 2) as heures_terrain,
  cs.cout_horaire_complet as cout_horaire,
  round((coalesce(b.duree_min, 0) + coalesce(b.trajet_min, case when b.site = 'lyon' and b.statut <> 'annulee' then 48 else 0 end)) / 60.0
    * cs.cout_horaire_complet, 2) as cout_mo,
  round(coalesce(p.cout_pieces, 0), 2) as cout_pieces,
  coalesce(f.ca_ht, 0) as ca_ht,
  coalesce(f.nb_factures, 0) as nb_factures,
  coalesce(f.impaye_ht, 0) as impaye_ht,
  f.date_facture,
  (b.date_intervention - b.date_demande::date) as delai_intervention_j,
  (f.date_facture - b.date_intervention) as delai_facturation_j,
  case
    when f.nb_factures > 0 then 'facturee'
    when b.site = 'lyon' and exists (
      select 1 from public.factures fu where fu.site = 'lyon' and fu.nature = 'intervention' and fu.intervention_id is null
        and fu.client_id = b.client_id and fu.date_facture between b.date_intervention and b.date_intervention + 120) then 'facture_non_referencee_probable'
    when (b.statut in ('terminee', 'client_absent') and b.type in ('depannage', 'revisite', 'controle_etancheite') and not b.sous_contrat) then 'non_facturee'
    else 'non_facturable'
  end as statut_facturation,
  round(coalesce(f.ca_ht, 0)
    - (coalesce(b.duree_min, 0) + coalesce(b.trajet_min, case when b.site = 'lyon' and b.statut <> 'annulee' then 48 else 0 end)) / 60.0
      * cs.cout_horaire_complet
    - coalesce(p.cout_pieces, 0), 2) as marge_directe,
  b.panne_predite, b.confiance, b.cree_par
from base b
left join fac f on f.intervention_id = b.id
left join pcs p on p.intervention_id = b.id
left join public.v_cout_techniciens_site cs on cs.site = b.site;

create or replace view public.v_marge_site with (security_invoker = true) as
with f as (
  select site, sum(montant_ht) as ca_total_ht,
    sum(montant_ht) filter (where nature in ('intervention', 'reparation', 'contrat')) as ca_sav_ht,
    sum(montant_ht) filter (where nature in ('intervention', 'reparation')) as ca_interventions_ht,
    sum(montant_ht) filter (where nature = 'contrat') as ca_contrats_ht,
    sum(montant_ht) filter (where nature in ('installation', 'acompte', 'vente_materiel')) as ca_installations_ht,
    sum(montant_ht) filter (where date_reglement is null) as impaye_ht,
    count(*) as nb_factures
  from public.factures where statut = 'emise' and not est_test and date_facture between date '2024-12-01' and date '2026-11-30' group by site
),
i as (
  select site, count(*) as nb_interventions, sum(heures_terrain) as heures_terrain, sum(cout_pieces) as cout_pieces,
    count(*) filter (where statut_facturation = 'non_facturee') as nb_non_facturees,
    count(*) filter (where facturable_attendu) as nb_facturables
  from public.v_interventions_finance
  where type <> 'installation' and date_intervention between date '2024-12-01' and date '2026-11-30'
  group by site
)
select f.site, f.nb_factures, i.nb_interventions, f.ca_total_ht, f.ca_sav_ht, f.ca_interventions_ht, f.ca_contrats_ht,
  f.ca_installations_ht, f.impaye_ht,
  round(i.heures_terrain, 0) as heures_terrain, c.nb_techniciens, c.cout_techniciens_fenetre as cout_mo, round(i.cout_pieces, 0) as cout_pieces,
  round(f.ca_sav_ht - c.cout_techniciens_fenetre - i.cout_pieces, 0) as marge_directe,
  round((f.ca_sav_ht - c.cout_techniciens_fenetre - i.cout_pieces) / nullif(f.ca_sav_ht, 0), 3) as taux_marge_directe,
  round(f.ca_sav_ht / nullif(i.heures_terrain, 0), 1) as ca_sav_par_heure_terrain,
  c.cout_horaire_complet, c.cout_horaire_paye_moyen,
  i.nb_facturables, i.nb_non_facturees
from f join i using (site) join public.v_cout_techniciens_site c using (site);

create or replace view public.v_marge_client with (security_invoker = true) as
with f as (
  select client_id, sum(montant_ht) as ca_total_ht, sum(montant_ht) filter (where date_reglement is null) as impaye_ht,
    max(nb_relances) as max_relances
  from public.factures where client_id is not null and statut = 'emise' and not est_test group by client_id
),
i as (
  select client_id, count(*) as nb_interventions, round(sum(cout_mo + cout_pieces), 0) as cout_interventions,
    count(*) filter (where statut_facturation = 'non_facturee') as nb_non_facturees,
    count(*) filter (where type = 'revisite') as nb_revisites
  from public.v_interventions_finance group by client_id
)
select c.id as client_id, c.raison_sociale, c.site, c.segment, c.ville,
  exists (select 1 from public.contrats ct where ct.client_id = c.id and ct.statut = 'actif') as contrat_actif,
  coalesce(i.nb_interventions, 0) as nb_interventions, coalesce(f.ca_total_ht, 0) as ca_total_ht,
  coalesce(i.cout_interventions, 0) as cout_interventions,
  coalesce(f.ca_total_ht, 0) - coalesce(i.cout_interventions, 0) as marge_directe,
  coalesce(f.impaye_ht, 0) as impaye_ht, coalesce(f.max_relances, 0) as max_relances,
  coalesce(i.nb_non_facturees, 0) as nb_non_facturees, coalesce(i.nb_revisites, 0) as nb_revisites
from public.clients c left join f on f.client_id = c.id left join i on i.client_id = c.id;

create or replace view public.v_flux_argent with (security_invoker = true) as
with nat as (
  select site, case when nature in ('intervention', 'reparation') then 'Interventions'
                    when nature = 'contrat' then 'Contrats'
                    when nature in ('installation', 'acompte', 'vente_materiel') then 'Installations et matériel'
                    else 'Autres' end as nature, montant_ht, date_reglement, date_echeance
  from public.factures where statut = 'emise' and not est_test
),
lbl as (select 'paris' as site, 'Paris' as nom union all select 'lyon', 'Lyon'),
moy as (
  select site, type, avg(ca_ht) as ca_moyen from public.v_interventions_finance
  where statut_facturation = 'facturee' and facturable_attendu group by site, type
),
nf as (
  select v.site, count(*) as n, sum(m.ca_moyen) as montant
  from public.v_interventions_finance v join moy m on m.site = v.site and m.type = v.type
  where v.statut_facturation = 'non_facturee' group by v.site
)
select 'facturation' as vue, l.nom as source, n.nature || ' ' || l.nom as cible, round(sum(n.montant_ht), 0) as montant, false as estime, 1 as niveau
from nat n join lbl l using (site) group by l.nom, n.nature
union all
select 'facturation', n.nature || ' ' || l.nom,
  case when n.date_reglement is not null then 'Encaissé'
       when n.date_echeance < date '2026-12-01' then 'Impayé échu (au 01/12/2026)'
       else 'Pas encore échu' end,
  round(sum(n.montant_ht), 0), false, 2
from nat n join lbl l using (site)
group by l.nom, n.nature, 3
union all
select 'facturation', l.nom, 'Non facturé (estimé)', round(nf.montant, 0), true, 1
from nf join lbl l using (site)
union all
select 'couts', l.nom, x.cible, round(x.montant, 0), false, 1
from public.v_marge_site s join lbl l using (site)
cross join lateral (values ('Main-d''œuvre terrain', s.cout_mo), ('Pièces (achat)', s.cout_pieces),
  ('Marge directe (avant frais généraux)', s.marge_directe)) as x(cible, montant);

create or replace view public.v_kpi_ceo with (security_invoker = true) as
select
  (select sum(ca_total_ht) from public.v_marge_site) as ca_total_ht,
  (select sum(ca_sav_ht) from public.v_marge_site) as ca_sav_ht,
  (select sum(marge_directe) from public.v_marge_site) as marge_directe,
  (select sum(impaye_ht) from public.v_marge_site) as impaye_ht,
  (select count(*) from public.v_interventions_finance where statut_facturation = 'non_facturee') as nb_non_facturees,
  (select montant from public.v_flux_argent where vue = 'facturation' and cible = 'Non facturé (estimé)' and source = 'Lyon') as non_facture_lyon_estime,
  (select count(*) from public.interventions where cree_par <> 'import' and not est_test) as interventions_creees_par_agents,
  (select count(*) from public.validations where not est_test) as validations_bureau,
  (select coalesce(sum(duree_sec), 0) from public.validations where not est_test) as secondes_validation,
  (select count(*) from public.factures where statut = 'brouillon' and not est_test) as nb_factures_brouillon,
  (select coalesce(sum(montant_ht), 0) from public.factures where statut = 'brouillon' and not est_test) as factures_brouillon_ht;

create or replace view public.v_factures_brouillon with (security_invoker = true) as
select f.id, f.site, f.intervention_id, f.client_id, c.raison_sociale, f.montant_ht, f.tva, f.montant_ttc, f.lignes, f.methode, f.created_at,
  'Draft, awaiting office validation'::text as libelle_statut
from public.factures f left join public.clients c on c.id = f.client_id
where f.statut = 'brouillon' and not f.est_test;

-- mark_test suit aussi les factures de l'app
create or replace function public.mark_test(p_intervention_id text, p_est_test boolean default true) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.interventions set est_test = p_est_test where id = p_intervention_id and source_site = 'app';
  update public.appels set est_test = p_est_test where intervention_id = p_intervention_id;
  update public.messages set est_test = p_est_test where intervention_id = p_intervention_id;
  update public.medias set est_test = p_est_test where intervention_id = p_intervention_id;
  update public.rapports set est_test = p_est_test where intervention_id = p_intervention_id;
  update public.validations set est_test = p_est_test where objet_type = 'intervention' and objet_id = p_intervention_id;
  update public.dataset_items set est_test = p_est_test where source_id = p_intervention_id;
  update public.factures set est_test = p_est_test where source = 'app' and intervention_id = p_intervention_id;
  update public.agent_actions set est_test = p_est_test where objet_type = 'intervention' and objet_id = p_intervention_id;
end $$;
revoke execute on function public.mark_test(text, boolean) from public, anon, authenticated;

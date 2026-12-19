-- Vues du cockpit CEO. Toutes en security_invoker (lecture démo anon via la RLS des tables).
-- Hypothèses (affichées dans l'app et dans docs/CLAIMS.md) :
--  * coût horaire technicien = milieu de la tranche de coût annuel chargé / (1 607 h × temps de travail) ;
--    technicien inconnu (Lyon LMA/DDE, ou vide) → moyenne des techniciens du site ;
--  * trajet Lyon inconnu (bons papier) → imputé avec la moyenne Paris (48 min) ; colonne trajet_impute ;
--  * pièces au prix d'achat du catalogue (pieces_utilisees × pieces.prix_achat_ht) ;
--  * marge directe = CA facturé − main-d'œuvre terrain − pièces, AVANT frais généraux (bureau, véhicules, loyers) ;
--  * « facturable attendu » = terminée ou client absent, type dépannage / revisite / contrôle d'étanchéité,
--    hors contrat (ni l'équipement ni l'intervention ne portent de contrat ; si l'équipement est inconnu,
--    le client n'a aucun contrat actif à la date) — règles de data/documents/conditions_contrats_2026.md ;
--  * Lyon : une partie des factures d'intervention n'a pas de n° de bon. Une intervention non liée qui a une
--    facture d'intervention non référencée du même client dans les 120 jours est classée « facture non référencée
--    (probable) », pas « non facturée ».

drop materialized view if exists public.mv_interventions_finance cascade;
drop view if exists public.v_interventions_finance_live cascade;
drop view if exists public.v_kpi_ceo, public.v_flux_argent, public.v_utilisation_techniciens, public.v_delais,
  public.v_marge_client, public.v_marge_panne, public.v_marge_technicien, public.v_marge_site,
  public.v_interventions_finance, public.v_cout_horaire_tech, public.v_cout_techniciens_site cascade;

-- Coût complet d'une heure terrain par site : coût chargé des techniciens SAV (froid + cuisine) sur la fenêtre
-- 01/12/2024 → 30/11/2026, au prorata de leur présence, divisé par les heures terrain (sur site + trajet) réalisées.
-- Le temps payé non passé chez le client (attente, dépôt, admin) est donc porté par les heures terrain.
create or replace view public.v_cout_techniciens_site with (security_invoker = true) as
with cout as (
  select site, count(*) as nb_techniciens,
    sum(cout_annuel_estime * greatest(0, least(coalesce(date_sortie, date '2026-11-30'), date '2026-11-30')
        - greatest(date_entree, date '2024-12-01')) / 365.0) as cout_fenetre,
    avg(cout_annuel_estime / (1607 * coalesce(nullif(temps_travail_pct, 0), 100) / 100.0)) as cout_horaire_paye_moyen
  from public.employes where est_technicien and specialite in ('froid', 'cuisine') group by site
),
heures as (
  select site, sum(coalesce(duree_min, 0) + coalesce(trajet_min, case when site = 'lyon' then 48 else 0 end)) / 60.0 as heures_terrain
  from public.interventions
  where statut in ('terminee', 'client_absent') and type <> 'installation'
    and coalesce(debut::date, date_prevue) between date '2024-12-01' and date '2026-11-30'
  group by site
)
select c.site, c.nb_techniciens, round(c.cout_fenetre, 0) as cout_techniciens_fenetre, round(h.heures_terrain, 0) as heures_terrain,
  round(c.cout_fenetre / nullif(h.heures_terrain, 0), 2) as cout_horaire_complet,
  round(c.cout_horaire_paye_moyen, 2) as cout_horaire_paye_moyen
from cout c join heures h using (site);

-- Calcul complet (lent) ; l'historique importé est matérialisé, les interventions créées par l'app restent en direct.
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
  from public.factures where intervention_id is not null group by intervention_id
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

create materialized view public.mv_interventions_finance as
  select * from public.v_interventions_finance_live where source_site <> 'app';
create unique index mv_interventions_finance_id on public.mv_interventions_finance(id);
create index mv_interventions_finance_site on public.mv_interventions_finance(site, type);

create or replace view public.v_interventions_finance with (security_invoker = true) as
  select * from public.mv_interventions_finance
  union all
  select * from public.v_interventions_finance_live where source_site = 'app';

-- À relancer après un ré-import (node supabase/seed/import.mjs) : select public.refresh_cockpit();
create or replace function public.refresh_cockpit() returns void language sql security definer set search_path = public as $$
  refresh materialized view concurrently public.mv_interventions_finance
$$;
revoke execute on function public.refresh_cockpit() from public, anon, authenticated;
grant select on public.mv_interventions_finance to anon, authenticated;


-- Marge / CA par site. Marge directe SAV = CA SAV (interventions + réparations + contrats)
-- − coût complet des techniciens SAV − pièces posées (prix d'achat), avant frais généraux.
-- Les installations / ventes de matériel sont affichées à part : leurs coûts (matériel, monteurs) ne sont pas dans les données.
create or replace view public.v_marge_site with (security_invoker = true) as
with f as (
  select site, sum(montant_ht) as ca_total_ht,
    sum(montant_ht) filter (where nature in ('intervention', 'reparation', 'contrat')) as ca_sav_ht,
    sum(montant_ht) filter (where nature in ('intervention', 'reparation')) as ca_interventions_ht,
    sum(montant_ht) filter (where nature = 'contrat') as ca_contrats_ht,
    sum(montant_ht) filter (where nature in ('installation', 'acompte', 'vente_materiel')) as ca_installations_ht,
    sum(montant_ht) filter (where date_reglement is null) as impaye_ht,
    count(*) as nb_factures
  from public.factures where date_facture between date '2024-12-01' and date '2026-11-30' group by site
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

create or replace view public.v_marge_technicien with (security_invoker = true) as
select v.technicien_id, e.prenom || ' ' || e.nom as nom, coalesce(e.site, v.site) as site, e.specialite, e.niveau_technique,
  count(*) as nb_interventions,
  round(sum(v.heures_terrain), 1) as heures_terrain,
  sum(v.ca_ht) as ca_ht, round(sum(v.cout_mo), 0) as cout_mo, round(sum(v.cout_pieces), 0) as cout_pieces,
  round(sum(v.marge_directe), 0) as marge_directe,
  round(avg((v.resultat = 'resolu')::int), 3) as taux_resolution,
  round(avg((v.resultat = 'piece_a_commander')::int), 3) as taux_piece_a_commander,
  round(avg((v.type = 'revisite')::int), 3) as part_revisites,
  round(avg((v.rapport = 'papier')::int), 3) as part_rapports_papier
from public.v_interventions_finance v
left join public.employes e on e.id = v.technicien_id
where v.technicien_id is not null
group by v.technicien_id, e.prenom, e.nom, e.site, v.site, e.specialite, e.niveau_technique;

create or replace view public.v_marge_panne with (security_invoker = true) as
select site, code_panne, count(*) as nb_interventions,
  sum(ca_ht) as ca_ht, round(sum(cout_mo), 0) as cout_mo, round(sum(cout_pieces), 0) as cout_pieces,
  round(sum(marge_directe), 0) as marge_directe,
  round(avg(marge_directe), 1) as marge_moyenne,
  round(avg((resultat = 'piece_a_commander')::int), 3) as taux_piece_a_commander,
  round(avg((resultat = 'resolu')::int), 3) as taux_resolution,
  round(avg(duree_min), 0) as duree_moyenne_min
from public.v_interventions_finance
where type in ('depannage', 'revisite')
group by site, code_panne;

create or replace view public.v_marge_client with (security_invoker = true) as
with f as (
  select client_id, sum(montant_ht) as ca_total_ht, sum(montant_ht) filter (where date_reglement is null) as impaye_ht,
    max(nb_relances) as max_relances
  from public.factures where client_id is not null group by client_id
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

create or replace view public.v_delais with (security_invoker = true) as
select site, type,
  count(*) as nb_interventions,
  percentile_cont(0.5) within group (order by delai_intervention_j) as delai_intervention_median_j,
  round(avg(delai_intervention_j), 1) as delai_intervention_moyen_j,
  percentile_cont(0.5) within group (order by delai_facturation_j) as delai_facturation_median_j,
  round(avg(delai_facturation_j), 1) as delai_facturation_moyen_j,
  percentile_cont(0.9) within group (order by delai_facturation_j) as delai_facturation_p90_j,
  round(avg((delai_facturation_j > 42)::int) filter (where delai_facturation_j is not null), 3) as part_facturee_apres_6_semaines,
  round(avg((statut_facturation = 'non_facturee')::int) filter (where facturable_attendu), 3) as part_non_facturee
from public.v_interventions_finance
where statut in ('terminee', 'client_absent')
group by rollup (site, type);

-- Utilisation : heures terrain (sur site + trajet) / capacité (jours « travail » au planning × 7 h)
create or replace view public.v_utilisation_techniciens with (security_invoker = true) as
with jours as (
  select technicien_id, count(*) filter (where statut = 'travail') as jours_travailles,
    count(*) filter (where statut = 'conge') as jours_conge,
    count(*) filter (where statut in ('maladie', 'formation')) as jours_absence
  from public.planning where date < '2026-12-01' group by technicien_id
),
h as (
  select technicien_id, count(*) as nb_interventions, sum(heures_terrain) as heures_terrain,
    sum(coalesce(duree_min, 0)) / 60.0 as heures_sur_site, sum(coalesce(trajet_min, 0)) / 60.0 as heures_trajet
  from public.v_interventions_finance where date_intervention < '2026-12-01' and statut <> 'annulee' group by technicien_id
)
select e.id as technicien_id, e.prenom || ' ' || e.nom as nom, e.site, e.specialite,
  coalesce(j.jours_travailles, 0) as jours_travailles, coalesce(j.jours_conge, 0) as jours_conge, coalesce(j.jours_absence, 0) as jours_absence,
  coalesce(h.nb_interventions, 0) as nb_interventions,
  round(coalesce(h.heures_terrain, 0), 0) as heures_terrain,
  round(coalesce(h.heures_sur_site, 0), 0) as heures_sur_site,
  round(coalesce(h.heures_trajet, 0), 0) as heures_trajet,
  coalesce(j.jours_travailles, 0) * 7 as heures_capacite,
  round(coalesce(h.heures_terrain, 0) / nullif(coalesce(j.jours_travailles, 0) * 7, 0), 3) as taux_utilisation,
  round(coalesce(h.nb_interventions, 0)::numeric / nullif(j.jours_travailles, 0), 2) as interventions_par_jour,
  (e.site = 'lyon' and e.initiales in (select initiales from public.employes where est_technicien and site = 'lyon'
     group by initiales having count(*) > 1)) as initiales_ambigues
from public.employes e
left join jours j on j.technicien_id = e.id
left join h on h.technicien_id = e.id
where e.est_technicien and e.specialite in ('froid', 'cuisine');

-- Flux « où part l'argent » pour un Sankey. Deux vues (colonne vue) :
--  * 'facturation' : site → nature de facture → encaissé / impayé échu / pas encore échu (date d'export 01/12/2026) ;
--                    + site → « Non facturé (estimé) » = interventions facturables sans facture × CA moyen du même site et type
--  * 'couts'       : site → main-d'œuvre terrain / pièces / marge directe (avant frais généraux)
create or replace view public.v_flux_argent with (security_invoker = true) as
with nat as (
  select site, case when nature in ('intervention', 'reparation') then 'Interventions'
                    when nature = 'contrat' then 'Contrats'
                    when nature in ('installation', 'acompte', 'vente_materiel') then 'Installations et matériel'
                    else 'Autres' end as nature, montant_ht, date_reglement, date_echeance
  from public.factures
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

-- KPI bandeau CEO
create or replace view public.v_kpi_ceo with (security_invoker = true) as
select
  (select sum(ca_total_ht) from public.v_marge_site) as ca_total_ht,
  (select sum(ca_sav_ht) from public.v_marge_site) as ca_sav_ht,
  (select sum(marge_directe) from public.v_marge_site) as marge_directe,
  (select sum(impaye_ht) from public.v_marge_site) as impaye_ht,
  (select count(*) from public.v_interventions_finance where statut_facturation = 'non_facturee') as nb_non_facturees,
  (select montant from public.v_flux_argent where vue = 'facturation' and cible = 'Non facturé (estimé)' and source = 'Lyon') as non_facture_lyon_estime,
  (select count(*) from public.interventions where cree_par <> 'import') as interventions_creees_par_agents,
  (select count(*) from public.validations) as validations_bureau,
  (select coalesce(sum(duree_sec), 0) from public.validations) as secondes_validation;

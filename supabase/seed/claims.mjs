// Génère docs/CLAIMS.md : chaque chiffre du pitch, sa requête SQL relançable et le résultat obtenu sur la base.
// Usage : node supabase/seed/claims.mjs
import fs from 'node:fs';
import path from 'node:path';
import { connect } from './db.mjs';

const HIST = `source_file in ('interventions_idf.csv','interventions_lyon.csv')`;

const CLAIMS = [
  {
    titre: 'Lyon facture 5 fois plus lentement que Paris',
    phrase: 'Entre l’intervention et la facture : 3 jours (médiane) à Paris, 15 jours à Lyon.',
    sql: `with x as (
  select i.site, min(f.date_facture) - coalesce(i.debut::date, i.date_prevue) as jours
  from interventions i join factures f on f.intervention_id = i.id and f.source = 'import'
  where i.${HIST}
  group by i.id, i.site, i.debut, i.date_prevue
)
select site, count(*) as interventions_facturees,
  percentile_cont(0.5) within group (order by jours) as delai_median_j,
  round(avg(jours), 1) as delai_moyen_j,
  percentile_cont(0.9) within group (order by jours) as delai_p90_j
from x group by site order by site;`,
    note: 'Lien facture ↔ intervention par n° (Paris : intervention_id ; Lyon : « Réf. bon »). Seules les interventions dont la facture porte le n° sont comptées.',
  },
  {
    titre: '22 % des bons Lyon n’ont pas de technicien identifiable',
    phrase: 'À Lyon, les bons papier portent des initiales ; LMA et DDE désignent chacune deux techniciens : 2 874 bons sur 12 942 ne peuvent être attribués à personne.',
    sql: `select i.tech_initiales, count(*) as nb_bons,
  round(100.0 * count(*) / (select count(*) from interventions where source_file = 'interventions_lyon.csv'), 1) as pct_bons_lyon,
  (select string_agg(e.id || ' ' || e.prenom || ' ' || e.nom, ', ' order by e.id) from employes e
    where e.initiales = i.tech_initiales and e.site = 'lyon' and e.est_technicien) as techniciens_possibles
from interventions i
where i.source_file = 'interventions_lyon.csv' and i.technicien_id is null
group by i.tech_initiales order by nb_bons desc;`,
    note: 'Initiales comparées aux techniciens de Vénissieux dans rh/salaries.csv (poste frigoriste / cuisine / monteur / chef d’équipe).',
  },
  {
    titre: 'L’heure de technicien coûte 29 % plus cher à Lyon',
    phrase: 'Rapporté aux heures réellement passées chez les clients, une heure terrain coûte 69 € à Lyon contre 54 € à Paris ; la marge directe SAV est de 29 % à Lyon contre 48 % à Paris.',
    sql: `select site, nb_techniciens, cout_mo as cout_techniciens_2_ans, heures_terrain, cout_horaire_complet, cout_horaire_paye_moyen,
  ca_sav_ht, ca_sav_par_heure_terrain, cout_pieces, marge_directe, taux_marge_directe
from v_marge_site order by site;`,
    note: 'Hypothèses : coût chargé = milieu de la tranche de rh/salaries.csv, au prorata de la présence entre le 01/12/2024 et le 30/11/2026 ; techniciens SAV = frigoristes, cuisine, chefs d’équipe (pas les monteurs) ; heures terrain = durée sur site + trajet des interventions terminées ou client absent hors installation ; **trajet Lyon inconnu (bons papier) imputé à 48 min, la moyenne Paris**. CA SAV = factures intervention + réparation + contrat. Marge avant frais généraux (bureau, véhicules, loyers). Définitions : vues v_cout_techniciens_site et v_marge_site (supabase/migrations/20261219144000_cockpit_views.sql).',
  },
  {
    titre: 'Un technicien lyonnais fait 1,6 intervention par jour travaillé, contre 2,0 à Paris',
    phrase: 'Heures terrain ÷ (jours « travail » au planning × 7 h) : 60 % à Paris, 48 % à Lyon ; 2,0 interventions par jour travaillé à Paris, 1,6 à Lyon.',
    sql: `select site, count(*) as techniciens, sum(jours_travailles) as jours_travailles,
  sum(heures_terrain) as heures_terrain, sum(heures_capacite) as heures_capacite,
  round(sum(heures_terrain) / nullif(sum(heures_capacite), 0), 3) as taux_utilisation,
  round(sum(nb_interventions)::numeric / nullif(sum(jours_travailles), 0), 2) as interventions_par_jour
from v_utilisation_techniciens
where not initiales_ambigues and jours_travailles > 0
group by site order by site;`,
    note: 'Planning rh/planning_techniciens.csv avant le 01/12/2026. Les 4 techniciens lyonnais aux initiales ambiguës sont exclus (leurs bons ne leur sont pas attribuables). Trajet Lyon imputé à 48 min.',
  },
  {
    titre: 'Lyon oublie de facturer 2,7 fois plus souvent que Paris',
    phrase: 'Interventions facturables (hors contrat) sans aucune facture : 7,5 % à Lyon, 2,8 % à Paris. Estimation du manque à gagner : ~117 k€ à Lyon, ~153 k€ à Paris sur 2 ans.',
    sql: `select v.site,
  count(*) filter (where v.facturable_attendu) as facturables,
  count(*) filter (where v.facturable_attendu and v.statut_facturation = 'facture_non_referencee_probable') as facture_non_referencee_probable,
  count(*) filter (where v.statut_facturation = 'non_facturee') as non_facturees,
  round(100.0 * count(*) filter (where v.statut_facturation = 'non_facturee') / nullif(count(*) filter (where v.facturable_attendu), 0), 1) as pct_non_facturees,
  (select montant from v_flux_argent f where f.vue = 'facturation' and f.cible = 'Non facturé (estimé)' and f.source = initcap(v.site)) as manque_a_gagner_estime_ht
from v_interventions_finance v where v.source_site <> 'app'
group by v.site order by v.site;`,
    note: 'Facturable = terminée ou client absent, dépannage / revisite / contrôle d’étanchéité, ni l’équipement (parc) ni l’intervention ne portent de contrat, et si l’équipement est inconnu le client n’a pas de contrat actif à la date (règles : data/documents/conditions_contrats_2026.md). **Prudent** : une intervention Lyon sans facture liée mais avec une facture d’intervention non référencée du même client dans les 120 jours n’est PAS comptée comme non facturée. Montant = nombre × CA moyen des interventions facturées du même site et du même type (estimation, étiquetée comme telle).',
  },
  {
    titre: '343 k€ de factures Lyon ne pointent vers aucun bon',
    phrase: '1 721 factures d’intervention lyonnaises (343 505 € HT) n’ont pas de n° de bon : impossible de savoir quelle intervention elles paient.',
    sql: `select site, count(*) as factures_intervention,
  count(*) filter (where intervention_id is null) as sans_reference,
  round(sum(montant_ht) filter (where intervention_id is null), 2) as montant_ht_sans_reference
from factures where nature = 'intervention' and source = 'import' group by site order by site;`,
    note: 'Colonne « Réf. bon » vide dans finance/factures_lyon_ebp.csv (nature INTERVENTION). Côté Paris, toutes les factures d’intervention portent un intervention_id.',
  },
  {
    titre: '1,6 M€ d’impayés échus',
    phrase: 'Au 01/12/2026 (date de l’export), 1,61 M€ HT de factures sont échues et non réglées.',
    sql: `select site, count(*) filter (where date_reglement is null and date_echeance < date '2026-12-01') as factures_echues_impayees,
  round(sum(montant_ht) filter (where date_reglement is null and date_echeance < date '2026-12-01'), 2) as impaye_echu_ht,
  round(sum(montant_ttc) filter (where date_reglement is null and date_echeance < date '2026-12-01'), 2) as impaye_echu_ttc,
  round(avg(nb_relances) filter (where date_reglement is null and date_echeance < date '2026-12-01'), 2) as relances_moyennes
from factures where source = 'import' group by rollup (site) order by site nulls last;`,
    note: 'Date de règlement vide = non réglée. Toutes dates de facture confondues (historique 01/12/2024 → 08/12/2026).',
  },
  {
    titre: '13 795 appels sans réponse, 17 527 appels « où en est mon intervention ? »',
    phrase: 'Sur 93 113 appels en 2 ans, 13 795 (15 %) n’ont pas été décrochés ; 17 527 étaient des demandes de suivi d’intervention (753 h au téléphone), la question qu’un agent peut traiter seul.',
    sql: `select file, count(*) as appels,
  count(*) filter (where not decroche) as non_decroches,
  round(100.0 * count(*) filter (where not decroche) / count(*), 1) as pct_non_decroches,
  round(avg(attente_s)) as attente_moyenne_s,
  count(*) filter (where motif = 'suivi_intervention') as appels_suivi_intervention,
  round(sum(duree_s) filter (where motif = 'suivi_intervention') / 3600.0) as heures_suivi_intervention,
  round(sum(duree_s) / 3600.0) as heures_au_telephone
from appels_aircall group by rollup (file) order by appels desc;`,
    note: 'telephonie/appels_aircall.csv, 01/12/2024 → 30/11/2026. Heures = durée décrochée (duree_s), hors attente.',
  },
  {
    titre: '100 % des bons Lyon sont ressaisis à la main, 8 jours après',
    phrase: 'Lyon : tous les bons sont papier, ressaisis en moyenne 9 jours (médiane 8) après l’intervention ; 35 % sans canal, 30 % sans priorité, 46 % sans équipement identifié. Paris : 21 % de rapports papier.',
    sql: `select site, count(*) as bons,
  round(100.0 * count(*) filter (where rapport = 'papier') / count(*), 1) as pct_papier,
  percentile_cont(0.5) within group (order by saisi_le - date_prevue) as delai_ressaisie_median_j,
  round(avg(saisi_le - date_prevue), 1) as delai_ressaisie_moyen_j,
  round(100.0 * count(*) filter (where canal is null) / count(*), 1) as pct_sans_canal,
  round(100.0 * count(*) filter (where priorite is null) / count(*), 1) as pct_sans_priorite,
  round(100.0 * count(*) filter (where equipement_id is null) / count(*), 1) as pct_sans_equipement_identifie
from interventions where ${HIST} group by site order by site;`,
    note: 'Lyon : colonne « Saisi le » de interventions_lyon.csv comparée à « Date interv ». Paris n’a pas de date de ressaisie.',
  },
  {
    titre: '1 intervention sur 5 est un retour',
    phrase: '21 % des interventions sont des revisites et 19 % des dépannages / revisites finissent en « pièce à commander » : la bonne pièce n’était pas dans le véhicule.',
    sql: `select site, count(*) as interventions,
  count(*) filter (where type = 'revisite') as revisites,
  round(100.0 * count(*) filter (where type = 'revisite') / count(*), 1) as pct_revisites,
  count(*) filter (where resultat = 'piece_a_commander') as pieces_a_commander,
  round(100.0 * count(*) filter (where resultat = 'piece_a_commander') / count(*) filter (where type in ('depannage','revisite')), 1) as pct_piece_a_commander_sur_depannages
from interventions where ${HIST} group by site order by site;`,
    note: 'Après dédoublonnage des 326 lignes en double exact de interventions_idf.csv. Lyon : type « RETOUR » = revisite.',
  },
  {
    titre: '37 clients existent à la fois dans le CRM Paris et dans le CRM Lyon',
    phrase: 'Même SIRET, deux fiches, deux codes client : 37 clients en double entre agences, et 53 SIRET en double à l’intérieur d’un même CRM (90 fiches en trop au total).',
    sql: `with s as (select siret, count(*) as fiches, count(distinct site) as sites from clients where siret is not null group by siret)
select count(*) filter (where sites = 2) as siret_dans_les_deux_crm,
  count(*) filter (where fiches > 1 and sites = 1) as siret_en_double_dans_un_meme_crm,
  sum(fiches - 1) filter (where fiches > 1) as fiches_en_trop,
  (select count(*) from clients where siret is null) as fiches_sans_siret
from s;`,
    note: 'SIRET normalisé (espaces supprimés). Les 124 fiches sans SIRET (dont 96 à Lyon) ne sont pas rapprochables et ne sont pas comptées.',
  },
  {
    titre: 'Un tiers du temps terrain parisien se passe en voiture',
    phrase: 'Paris : 48 min de trajet en moyenne pour 86 min sur site — 36 % du temps terrain est du trajet. (Lyon : trajet non saisi sur les bons papier.)',
    sql: `select site, count(*) as interventions,
  round(avg(trajet_min), 1) as trajet_moyen_min, round(avg(duree_min), 1) as sur_site_moyen_min,
  round(100.0 * sum(trajet_min) / nullif(sum(trajet_min) + sum(duree_min), 0), 1) as pct_temps_en_trajet,
  round(sum(trajet_min) / 60.0) as heures_trajet
from interventions where ${HIST} and statut = 'terminee' group by site order by site;`,
    note: 'Lyon : pas de colonne trajet dans interventions_lyon.csv → valeurs nulles.',
  },
];

const fmt = (v) => {
  if (v == null) return '—';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const n = Number(v);
  if (typeof v !== 'boolean' && v !== '' && Number.isFinite(n) && !/^[A-Z]/.test(String(v))) return n.toLocaleString('fr-FR', { maximumFractionDigits: 3 });
  return String(v).replace(/\|/g, '/');
};

const db = await connect();
let md = `# CLAIMS — chaque chiffre du pitch, sa requête, son résultat

Généré par \`node supabase/seed/claims.mjs\` le ${new Date().toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })} sur la base Supabase \`kaoly-hack\`
(import de \`data/\` par \`supabase/seed/import.mjs\`, réconcilié : factures 31 663 Paris = 20 610 246,42 € HT, 9 661 Lyon = 6 131 615,54 € HT).
Chaque requête se relance telle quelle dans l'éditeur SQL Supabase (schéma \`public\`). Les vues \`v_*\` sont définies dans
\`supabase/migrations/20261219144000_cockpit_views.sql\` avec leurs hypothèses. Un chiffre qui n'est pas ici ne se dit pas au pitch.

`;
let i = 0;
for (const c of CLAIMS) {
  i++;
  const { rows, fields } = await db.query(c.sql);
  md += `## ${i}. ${c.titre}\n\n**À dire :** ${c.phrase}\n\n\`\`\`sql\n${c.sql}\n\`\`\`\n\n**Résultat :**\n\n`;
  md += `| ${fields.map((f) => f.name).join(' | ')} |\n| ${fields.map(() => '---').join(' | ')} |\n`;
  for (const r of rows) md += `| ${fields.map((f) => fmt(r[f.name])).join(' | ')} |\n`;
  md += `\n*Source et hypothèses :* ${c.note}\n\n`;
  console.log('ok', i, c.titre);
}
await db.end();
fs.writeFileSync(path.resolve(import.meta.dirname, '../../docs/CLAIMS.md'), md);
console.log('écrit docs/CLAIMS.md');

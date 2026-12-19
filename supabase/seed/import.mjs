// Import Paris + Lyon → Supabase. Idempotent (upsert sur la clé d'origine).
// Usage : node supabase/seed/import.mjs [table ...]   (défaut : toutes les tables v1)
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import { connect } from './db.mjs';
import {
  parseFrenchNumber, parseFrDate, parseLyonDuration, normalizeSiret, normalizePhone,
  normalizeLyonType, normalizeLyonCanal, snake, agenceToSite, trancheMidpoint,
  familleEquipement, specialiteFromPoste, ouiNon,
} from '../../packages/shared/normalize.ts';

const DATA = path.resolve(import.meta.dirname, '../../data');
const read = (rel, delimiter = ',') =>
  parse(fs.readFileSync(path.join(DATA, rel), 'utf8').replace(/^﻿/, ''), {
    columns: true, delimiter, skip_empty_lines: true, relax_quotes: true,
  });
const nz = (s) => (s == null || String(s).trim() === '' ? null : String(s).trim());
const int = (s) => { const n = parseFrenchNumber(s); return n == null ? null : Math.round(n); };

async function upsert(db, table, cols, rows, pk = ['id']) {
  // déduplique sur la clé (le fichier Paris contient des lignes en double exact)
  const seen = new Map();
  const pkIdx = pk.map((k) => cols.indexOf(k));
  for (const r of rows) seen.set(pkIdx.map((i) => r[i]).join('|'), r);
  const uniq = [...seen.values()];
  const per = Math.floor(30000 / cols.length);
  const upd = cols.filter((c) => !pk.includes(c)).map((c) => `${c}=excluded.${c}`).join(',');
  for (let i = 0; i < uniq.length; i += per) {
    const chunk = uniq.slice(i, i + per);
    const vals = [];
    const ph = chunk.map((r, j) => `(${r.map((_, k) => { vals.push(r[k]); return `$${j * cols.length + k + 1}`; }).join(',')})`);
    await db.query(
      `insert into public.${table} (${cols.join(',')}) values ${ph.join(',')} on conflict (${pk.join(',')}) do update set ${upd}`,
      vals,
    );
  }
  console.log(`${table}: ${rows.length} lignes lues, ${uniq.length} uniques upsertées`);
  return uniq.length;
}

// ───────── employés / techniciens ─────────
async function importEmployes(db) {
  const rows = read('rh/salaries.csv');
  const sites = { paris: [48.9333, 2.3], lyon: [45.6975, 4.8867] };
  const cols = ['id', 'site', 'prenom', 'nom', 'initiales', 'poste', 'service', 'manager_id', 'date_entree', 'date_sortie',
    'contrat', 'temps_travail_pct', 'niveau_technique', 'cout_annuel_tranche', 'cout_annuel_estime', 'email',
    'est_technicien', 'specialite', 'lat', 'lng'];
  const out = rows.map((r) => {
    const site = agenceToSite(r.site);
    const spec = specialiteFromPoste(r.poste);
    return [r.matricule, site, nz(r.prenom), nz(r.nom), nz(r.initiales), nz(r.poste), nz(r.service), nz(r.manager),
      parseFrDate(r.date_entree), parseFrDate(r.date_sortie), nz(r.contrat), int(r.temps_travail_pct),
      nz(r.niveau_technique), nz(r.cout_annuel_charge_tranche), trancheMidpoint(r.cout_annuel_charge_tranche),
      nz(r.email), spec !== null, spec, sites[site][0], sites[site][1]];
  });
  return upsert(db, 'employes', cols, out);
}

// ───────── clients ─────────
async function importClients(db) {
  const idf = read('crm/clients_idf_sellsy.csv');
  const ly = read('crm/clients_lyon_ebp.csv', ';');
  const segMap = new Map(idf.map((r) => [r.segment.toLowerCase(), r.segment]));
  const cols = ['id', 'site', 'source_site', 'source_id', 'raison_sociale', 'enseigne', 'segment', 'adresse', 'code_postal',
    'ville', 'siret', 'contact', 'telephone', 'telephone_norm', 'email', 'commercial_ref', 'date_creation', 'actif', 'encours_autorise'];
  const out = [
    ...idf.map((r) => [r.id_client, 'paris', 'paris', r.id_client, r.raison_sociale, nz(r.enseigne_groupe), nz(r.segment),
      nz(r.adresse), nz(r.code_postal), nz(r.ville), normalizeSiret(r.siret), nz(r.contact_principal), nz(r.telephone),
      normalizePhone(r.telephone), nz(r.email), nz(r.commercial_id), parseFrDate(r.date_creation), r.statut !== 'inactif', null]),
    ...ly.map((r) => [r.Code, 'lyon', 'lyon', r.Code, r.Nom, null,
      segMap.get((r['Catégorie'] || '').toLowerCase()) ?? nz(r['Catégorie']),
      nz(r['Adresse 1']), nz(r.CP), nz(r.Ville), normalizeSiret(r.Siret), null, nz(r['Tél']), normalizePhone(r['Tél']),
      null, nz(r['Représentant']), parseFrDate(r['Date création']), ouiNon(r.Actif) ?? true, parseFrenchNumber(r['Encours autorisé'])]),
  ];
  return upsert(db, 'clients', cols, out);
}

// ───────── équipements ─────────
async function importEquipements(db) {
  const rows = read('parc/parc_equipements.csv');
  const cols = ['id', 'client_id', 'site', 'type', 'famille', 'marque', 'modele', 'numero_serie', 'date_mise_en_service',
    'vendu_par_brevane', 'fluide', 'charge_kg', 'contrat_id', 'dernier_controle_etancheite', 'localisation'];
  const out = rows.map((r) => [r.equipement_id, r.client_ref, agenceToSite(r.agence), nz(r.type), familleEquipement(r.type),
    nz(r.marque), nz(r.modele), nz(r.numero_serie), parseFrDate(r.date_mise_en_service), ouiNon(r.vendu_par_brevane),
    nz(r.fluide), parseFrenchNumber(r.charge_kg), nz(r.contrat_id), parseFrDate(r.dernier_controle_etancheite), nz(r.localisation)]);
  return upsert(db, 'equipements', cols, out);
}

// ───────── planning ─────────
async function importPlanning(db) {
  const rows = read('rh/planning_techniciens.csv');
  const out = rows.map((r) => [r.date, r.matricule, r.statut, r.astreinte === 'oui']);
  return upsert(db, 'planning', ['date', 'technicien_id', 'statut', 'astreinte'], out, ['date', 'technicien_id']);
}

// ───────── interventions ─────────
const ICOLS = ['id', 'site', 'source_site', 'source_id', 'source_file', 'client_id', 'equipement_id', 'materiel_libre', 'type',
  'priorite', 'canal', 'symptome', 'technicien_id', 'tech_initiales', 'date_demande', 'date_prevue', 'creneau', 'debut',
  'trajet_min', 'duree_min', 'statut', 'resultat', 'code_panne', 'compte_rendu', 'rapport', 'contrat_id',
  'intervention_origine', 'nb_equipements', 'piece_attendue', 'notes_dispatch', 'saisi_le', 'cree_par'];

async function importInterventions(db) {
  const { rows: techs } = await db.query(`select id, initiales from public.employes where est_technicien and site='lyon'`);
  const byInit = new Map();
  for (const t of techs) byInit.set(t.initiales, [...(byInit.get(t.initiales) ?? []), t.id]);
  const lyonTech = (ini) => { const l = byInit.get(nz(ini)); return l && l.length === 1 ? l[0] : null; };

  const idf = read('interventions/interventions_idf.csv');
  const ly = read('interventions/interventions_lyon.csv', ';');
  const pl = read('interventions/interventions_planifiees.csv');
  const out = [
    ...idf.map((r) => {
      const debut = parseFrDate(r.debut_intervention);
      return [r.intervention_id, 'paris', 'paris', r.intervention_id, 'interventions_idf.csv', r.client_ref, nz(r.equipement_id), null,
        nz(r.type), nz(r.priorite), nz(r.canal), nz(r.symptome_client), nz(r.technicien), null, parseFrDate(r.date_demande),
        debut ? debut.slice(0, 10) : null, null, debut, int(r.trajet_min), int(r.duree_sur_site_min), nz(r.statut), nz(r.resultat),
        nz(r.code_panne), nz(r.compte_rendu), nz(r.rapport), nz(r.contrat_id), nz(r.intervention_origine), int(r.nb_equipements),
        null, null, null, 'import'];
    }),
    ...ly.map((r) => {
      const mat = nz(r['Matériel']);
      const isEq = mat && /^EQ-\d+$/.test(mat);
      return [r['N° bon'], 'lyon', 'lyon', r['N° bon'], 'interventions_lyon.csv', r['Code client'], isEq ? mat : null, isEq ? null : mat,
        normalizeLyonType(r.Type), nz(r.Prio), normalizeLyonCanal(r.Canal), nz(r['Panne signalée']), lyonTech(r.Tech), nz(r.Tech),
        parseFrDate(r['Date demande']), parseFrDate(r['Date interv']), null, null, null, parseLyonDuration(r['Durée']),
        snake(r.Etat), snake(r['Résultat']), null, nz(r.Observations), 'papier', null, null, 1, null, null, parseFrDate(r['Saisi le']), 'import'];
    }),
    ...pl.map((r) => {
      const site = agenceToSite(r.agence);
      return [r.planif_id, site, site, r.planif_id, 'interventions_planifiees.csv', r.client_ref, nz(r.equipement_id), null,
        nz(r.type), nz(r.priorite), null, null, nz(r.technicien), null, null, r.date_prevue, nz(r.creneau_prevu), null, null, null,
        nz(r.statut), null, null, null, null, null, nz(r.intervention_origine), 1, nz(r.piece_attendue), nz(r.notes_dispatch), null, 'import'];
    }),
  ];
  return upsert(db, 'interventions', ICOLS, out);
}

// ───────── factures ─────────
async function importFactures(db) {
  const fi = read('finance/factures_idf_sage.csv');
  const fl = read('finance/factures_lyon_ebp.csv', ';');
  const { rows: cl } = await db.query(`select id, raison_sociale from public.clients where site='paris'`);
  const byName = new Map();
  for (const c of cl) byName.set(c.raison_sociale, byName.has(c.raison_sociale) ? null : c.id); // null si homonyme
  const cols = ['id', 'site', 'source_site', 'source_id', 'client_id', 'client_libelle', 'nature', 'intervention_id', 'contrat_id',
    'montant_ht', 'tva', 'montant_ttc', 'date_facture', 'date_echeance', 'date_reglement', 'nb_relances'];
  const out = [
    ...fi.map((r) => [r.numero, 'paris', 'paris', r.numero, nz(r.client_ref) ?? byName.get(nz(r.client_libelle)) ?? null,
      nz(r.client_libelle), nz(r.nature), nz(r.intervention_id), nz(r.contrat_id), parseFrenchNumber(r.montant_ht),
      parseFrenchNumber(r.tva), parseFrenchNumber(r.montant_ttc), parseFrDate(r.date_facture), parseFrDate(r.date_echeance),
      parseFrDate(r.date_reglement), int(r.nb_relances)]),
    ...fl.map((r) => {
      const ht = parseFrenchNumber(r['Total HT']);
      const ttc = parseFrenchNumber(r['Total TTC']);
      return [r['N° pièce'], 'lyon', 'lyon', r['N° pièce'], r['Code client'], null, snake(r.Nature), nz(r['Réf. bon']), null,
        ht, ttc != null && ht != null ? Math.round((ttc - ht) * 100) / 100 : null, ttc, parseFrDate(r.Date),
        parseFrDate(r['Echéance']), parseFrDate(r['Réglée le']), int(r.Relances)];
    }),
  ];
  return upsert(db, 'factures', cols, out);
}

// Tables sans clé d'origine : on vide puis on réinsère (idempotent).
async function replaceAll(db, table, cols, rows) {
  await db.query(`truncate public.${table} restart identity`);
  const per = Math.floor(30000 / cols.length);
  for (let i = 0; i < rows.length; i += per) {
    const chunk = rows.slice(i, i + per);
    const vals = [];
    const ph = chunk.map((r, j) => `(${r.map((_, k) => { vals.push(r[k]); return `$${j * cols.length + k + 1}`; }).join(',')})`);
    await db.query(`insert into public.${table} (${cols.join(',')}) values ${ph.join(',')}`, vals);
  }
  console.log(`${table}: ${rows.length} lignes insérées`);
  return rows.length;
}

// ───────── v2 : contrats, pièces, pièces utilisées, appels Aircall ─────────
async function importContrats(db) {
  const rows = read('contrats/contrats_maintenance.csv');
  const cols = ['id', 'site', 'source_site', 'client_id', 'formule', 'date_debut', 'date_fin', 'reconduction', 'prix_annuel_ht',
    'nb_equipements', 'statut', 'dernier_renouvellement'];
  const out = rows.map((r) => {
    const site = r.contrat_id.startsWith('CT-LY') ? 'lyon' : 'paris';
    return [r.contrat_id, site, site, nz(r.client_ref), nz(r.formule), parseFrDate(r.date_debut), parseFrDate(r.date_fin),
      nz(r.reconduction), parseFrenchNumber(r.prix_annuel_ht), int(r.nb_equipements), nz(r.statut), parseFrDate(r.dernier_renouvellement)];
  });
  return upsert(db, 'contrats', cols, out);
}

async function importPieces(db) {
  const cat = read('stock/catalogue_pieces.csv');
  const stock = new Map(read('stock/stock_magasins.csv').map((r) => [r.ref, r]));
  const cols = ['ref', 'libelle', 'famille', 'marque', 'prix_achat_ht', 'prix_vente_ht', 'stock_gennevilliers', 'stock_venissieux', 'seuil_reappro'];
  const out = cat.map((r) => {
    const s = stock.get(r.ref) ?? {};
    return [r.ref, nz(r.libelle), nz(r.famille), nz(r.marque), parseFrenchNumber(r.prix_achat_ht), parseFrenchNumber(r.prix_vente_ht),
      int(s.stock_gennevilliers), int(s.stock_venissieux), int(s.seuil_reappro)];
  });
  return upsert(db, 'pieces', cols, out, ['ref']);
}

async function importPiecesUtilisees(db) {
  const rows = read('interventions/pieces_utilisees.csv');
  return replaceAll(db, 'pieces_utilisees', ['intervention_id', 'ref_piece', 'quantite', 'origine'],
    rows.map((r) => [r.intervention_id, nz(r.ref_piece), parseFrenchNumber(r.quantite), nz(r.origine)]));
}

async function importAircall(db) {
  const rows = read('telephonie/appels_aircall.csv');
  const { rows: cl } = await db.query('select id from public.clients');
  const known = new Set(cl.map((c) => c.id));
  const site = (f) => (/lyon/i.test(f) ? 'lyon' : /idf/i.test(f) ? 'paris' : null);
  return replaceAll(db, 'appels_aircall',
    ['site', 'date_heure', 'file', 'numero', 'telephone_norm', 'client_id', 'attente_s', 'decroche', 'duree_s', 'agent_id', 'motif', 'note'],
    rows.map((r) => [site(r.file), parseFrDate(r.date_heure), nz(r.file), nz(r.numero_appelant), normalizePhone(r.numero_appelant),
      known.has(nz(r.client_ref)) ? nz(r.client_ref) : null, int(r.attente_s), ouiNon(r.decroche), int(r.duree_s), nz(r.agent),
      nz(r.motif), nz(r.note)]));
}

async function importDevis(db) {
  const rows = read('commerce/devis.csv');
  const { rows: cl } = await db.query('select id from public.clients');
  const known = new Set(cl.map((c) => c.id));
  const cols = ['id', 'site', 'source_site', 'client_id', 'client_ref', 'date_demande', 'date_envoi', 'date_reponse', 'origine', 'objet',
    'montant_ht', 'statut', 'redige_par', 'intervention_liee'];
  const out = rows.map((r) => {
    const site = agenceToSite(r.agence);
    return [r.devis_id, site, site, known.has(nz(r.client_ref)) ? nz(r.client_ref) : null, nz(r.client_ref), parseFrDate(r.date_demande),
      parseFrDate(r.date_envoi), parseFrDate(r.date_reponse), nz(r.origine), nz(r.objet), parseFrenchNumber(r.montant_ht), nz(r.statut),
      nz(r.redige_par), nz(r.intervention_liee)];
  });
  return upsert(db, 'devis', cols, out);
}

const STEPS = { employes: importEmployes, clients: importClients, equipements: importEquipements,
  planning: importPlanning, interventions: importInterventions, factures: importFactures,
  contrats: importContrats, pieces: importPieces, pieces_utilisees: importPiecesUtilisees, appels_aircall: importAircall, devis: importDevis };

const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(STEPS);
const db = await connect();
try {
  for (const k of want) { const t = Date.now(); await STEPS[k](db); console.log(`  (${((Date.now() - t) / 1000).toFixed(1)} s)`); }
} finally { await db.end(); }

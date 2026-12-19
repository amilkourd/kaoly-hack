// Réconciliation import ↔ fichiers du cas : lignes et totaux € identiques, par site.
// Lecture des CSV indépendante de l'import (parseur minimal ici), comparée à la base en ligne.
// Se saute si SUPABASE_DB_PASSWORD n'est pas disponible (.env.local absent).
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'csv-parse/sync';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error module JS sans types
import { connect, loadEnv } from '../seed/db.mjs';

loadEnv();
const HAS_DB = Boolean(process.env.SUPABASE_DB_PASSWORD);
const DATA = path.resolve(__dirname, '../../data');

type Row = Record<string, string>;
const csv = (rel: string, delimiter = ','): Row[] =>
  parse(fs.readFileSync(path.join(DATA, rel), 'utf8').replace(/^﻿/, ''), { columns: true, delimiter, skip_empty_lines: true, relax_quotes: true });
// « 1 140,00 » → 1140 ; « 1140.0 » → 1140
const num = (s: string) => (s && s.trim() ? Number(s.replace(/[\s  ]/g, '').replace(',', '.')) : 0);
const cents = (x: number) => Math.round(x * 100);
const uniq = (rows: Row[], key: (r: Row) => string) => new Set(rows.map(key)).size;

describe.skipIf(!HAS_DB)('réconciliation import ↔ data/ (par site)', () => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let db: any;
  const q = async (sql: string) => (await db.query(sql)).rows as Record<string, string>[];
  const bySite = async (sql: string) => Object.fromEntries((await q(sql)).map((r) => [r.site, r]));
  beforeAll(async () => { db = await connect(); }, 30_000);
  afterAll(async () => { await db?.end(); });

  it('factures : nombre, total HT et TTC au centime', async () => {
    const idf = csv('finance/factures_idf_sage.csv');
    const ly = csv('finance/factures_lyon_ebp.csv', ';');
    const base = await bySite(`select site, count(*) n, sum(montant_ht) ht, sum(montant_ttc) ttc from factures where source = 'import' group by site`);
    expect(Number(base.paris.n)).toBe(idf.length);
    expect(Number(base.lyon.n)).toBe(ly.length);
    expect(cents(Number(base.paris.ht))).toBe(cents(idf.reduce((a, r) => a + num(r.montant_ht), 0)));
    expect(cents(Number(base.lyon.ht))).toBe(cents(ly.reduce((a, r) => a + num(r['Total HT']), 0)));
    expect(cents(Number(base.paris.ttc))).toBe(cents(idf.reduce((a, r) => a + num(r.montant_ttc), 0)));
    expect(cents(Number(base.lyon.ttc))).toBe(cents(ly.reduce((a, r) => a + num(r['Total TTC']), 0)));
  });

  it('factures de l’app (brouillons Frost) : jamais mélangées à l’import', async () => {
    const [r] = await q(`select count(*) filter (where source = 'import' and statut <> 'emise') imp_non_emise,
      count(*) filter (where source = 'app' and id not like 'FB-%') app_mal_nommee from factures`);
    expect(Number(r.imp_non_emise)).toBe(0);
    expect(Number(r.app_mal_nommee)).toBe(0);
  });

  it('interventions historiques : une ligne par identifiant (doublons exacts Paris fusionnés) + planifiées', async () => {
    const idf = csv('interventions/interventions_idf.csv');
    const ly = csv('interventions/interventions_lyon.csv', ';');
    const pl = csv('interventions/interventions_planifiees.csv');
    const base = await bySite(`select site,
      count(*) filter (where source_file = 'interventions_idf.csv' or source_file = 'interventions_lyon.csv') hist,
      count(*) filter (where source_file = 'interventions_planifiees.csv') plan,
      sum(duree_min) filter (where source_file = 'interventions_lyon.csv') duree_lyon
      from interventions where source_site <> 'app' group by site`);
    expect(idf.length - uniq(idf, (r) => r.intervention_id)).toBe(326); // doublons exacts documentés
    expect(Number(base.paris.hist)).toBe(uniq(idf, (r) => r.intervention_id));
    expect(Number(base.lyon.hist)).toBe(ly.length);
    expect(Number(base.paris.plan)).toBe(pl.filter((r) => !/v[ée]nissieux/i.test(r.agence)).length);
    expect(Number(base.lyon.plan)).toBe(pl.filter((r) => /v[ée]nissieux/i.test(r.agence)).length);
    // durées Lyon « 1h16 » / « 58 » → minutes
    const dur = (s: string) => { const m = s.trim().toLowerCase().match(/^(\d+)\s*h\s*(\d{0,2})$/); return m ? +m[1] * 60 + (m[2] ? +m[2] : 0) : Math.round(num(s)); };
    expect(Number(base.lyon.duree_lyon)).toBe(ly.reduce((a, r) => a + dur(r['Durée'] ?? ''), 0));
  });

  it('clients, équipements par site', async () => {
    const base = await bySite(`select c.site, count(*) n, (select count(*) from equipements e where e.site = c.site) eq from clients c group by c.site`);
    expect(Number(base.paris.n)).toBe(csv('crm/clients_idf_sellsy.csv').length);
    expect(Number(base.lyon.n)).toBe(csv('crm/clients_lyon_ebp.csv', ';').length);
    const parc = csv('parc/parc_equipements.csv');
    expect(Number(base.paris.eq)).toBe(parc.filter((r) => !/v[ée]nissieux/i.test(r.agence)).length);
    expect(Number(base.lyon.eq)).toBe(parc.filter((r) => /v[ée]nissieux/i.test(r.agence)).length);
  });

  it('contrats : nombre et total annuel HT par site', async () => {
    const ct = csv('contrats/contrats_maintenance.csv');
    const base = await bySite(`select site, count(*) n, sum(prix_annuel_ht) total from contrats group by site`);
    for (const [site, prefix] of [['paris', 'CT-IDF'], ['lyon', 'CT-LY']] as const) {
      const rows = ct.filter((r) => r.contrat_id.startsWith(prefix));
      expect(Number(base[site].n)).toBe(rows.length);
      expect(cents(Number(base[site].total))).toBe(cents(rows.reduce((a, r) => a + num(r.prix_annuel_ht), 0)));
    }
  });

  it('devis : nombre et total HT par site', async () => {
    const dv = csv('commerce/devis.csv');
    const base = await bySite(`select site, count(*) n, sum(montant_ht) ht from devis where not est_test group by site`);
    for (const [site, agence] of [['paris', /gennevilliers/i], ['lyon', /v[ée]nissieux/i]] as const) {
      const rows = dv.filter((r) => agence.test(r.agence));
      expect(Number(base[site].n)).toBe(rows.length);
      expect(cents(Number(base[site].ht))).toBe(cents(rows.reduce((a, r) => a + num(r.montant_ht), 0)));
    }
  });

  it('planning, salariés, pièces utilisées, appels', async () => {
    const [r] = await q(`select (select count(*) from planning) planning, (select count(*) from employes) employes,
      (select count(*) from pieces_utilisees where source = 'import') pu, (select sum(quantite) from pieces_utilisees where source = 'import') pu_qte,
      (select count(*) from appels_aircall) appels, (select count(*) from pieces) pieces`);
    expect(Number(r.planning)).toBe(csv('rh/planning_techniciens.csv').length);
    expect(Number(r.employes)).toBe(csv('rh/salaries.csv').length);
    const pu = csv('interventions/pieces_utilisees.csv');
    expect(Number(r.pu)).toBe(pu.length);
    expect(Math.round(Number(r.pu_qte) * 1000)).toBe(Math.round(pu.reduce((a, x) => a + num(x.quantite), 0) * 1000));
    expect(Number(r.appels)).toBe(csv('telephonie/appels_aircall.csv').length);
    expect(Number(r.pieces)).toBe(csv('stock/catalogue_pieces.csv').length);
  });
});

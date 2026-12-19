/**
 * buildDataset() — NODE UNIQUEMENT (lit data/). Ne pas importer depuis le navigateur.
 * Source réelle : data/interventions/interventions_idf.csv (symptome_client → code_panne constaté),
 * joint à data/parc/parc_equipements.csv (type, mise en service). Lyon n'a pas de code panne
 * structuré (seulement des observations libres) : exclu du jeu étiqueté pour l'instant.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Dataset, DatasetItem } from "./types";
import { anonymize } from "./anonymize";
import { fnv1a, seasonOf } from "./features";

export function parseCsv(text: string, delim = ","): Record<string, string>[] {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows: string[][] = [];
  let row: string[] = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.length > 1 || row[0] !== "") rows.push(row);
      row = [];
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [h, ...rest] = rows;
  return rest.map((r) => Object.fromEntries(h.map((k, i) => [k, r[i] ?? ""])));
}

const slug = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

export type BuildOptions = {
  dataDir: string;
  /** % des items (par hash d'id) gardés dans le jeu de test fixe. */
  testPct?: number;
  /** % des items gardés dans le jeu d'entraînement (échantillon pour le navigateur). */
  trainPct?: number;
};

export function buildDataset({ dataDir, testPct = 4, trainPct = 14 }: BuildOptions): Dataset {
  const interv = parseCsv(readFileSync(join(dataDir, "interventions/interventions_idf.csv"), "utf8"));
  const parc = new Map(
    parseCsv(readFileSync(join(dataDir, "parc/parc_equipements.csv"), "utf8")).map((e) => [e.equipement_id, e]),
  );
  // Historique : nb d'interventions antérieures par équipement (toutes catégories)
  const byEq = new Map<string, number[]>();
  for (const r of interv) {
    const t = Date.parse(r.date_demande.replace(" ", "T"));
    if (!r.equipement_id || Number.isNaN(t)) continue;
    (byEq.get(r.equipement_id) ?? byEq.set(r.equipement_id, []).get(r.equipement_id)!).push(t);
  }
  for (const v of byEq.values()) v.sort((a, b) => a - b);

  const items: DatasetItem[] = [];
  for (const r of interv) {
    if (!r.symptome_client || !r.code_panne) continue;
    const h = fnv1a(r.intervention_id) % 100;
    const split = h < testPct ? "test" : h < testPct + trainPct ? "train" : null;
    if (!split) continue;
    const d = new Date(r.date_demande.replace(" ", "T"));
    const eq = parc.get(r.equipement_id);
    const mes = eq?.date_mise_en_service ? new Date(eq.date_mise_en_service) : null;
    const prior = (byEq.get(r.equipement_id) ?? []).filter((t) => t < d.getTime()).length;
    items.push({
      id: r.intervention_id,
      symptom: anonymize(r.symptome_client).text,
      equipmentType: eq?.type ? slug(eq.type) : "inconnu",
      equipmentAgeYears: mes ? +((d.getTime() - mes.getTime()) / 3.15576e10).toFixed(1) : null,
      priorHistory: prior,
      season: seasonOf(d),
      agency: "idf",
      label: r.code_panne,
      labelCode: r.code_panne,
      split,
    });
  }
  items.sort((a, b) => (a.id < b.id ? -1 : 1));
  const labels = [...new Set(items.map((i) => i.label))].sort();
  return {
    items,
    labels,
    demo: false,
    source:
      "Historique réel du cas : interventions_idf.csv (symptôme client → code panne constaté par le technicien), " +
      "joint à parc_equipements.csv. Échantillon déterministe (hash de l'id). Lyon exclu : pas de code panne structuré.",
    builtAt: new Date().toISOString(),
  };
}

import type { DatasetItem, PredictInput } from "./types";

/** Métadonnées de featurisation, figées avec le modèle (vocabulaire, types d'équipement). */
export type FeatureMeta = {
  vocab: string[];
  equipmentTypes: string[];
  seasons: DatasetItem["season"][];
};

export const SEASONS: DatasetItem["season"][] = ["hiver", "printemps", "ete", "automne"];

const STOP = new Set(["le", "la", "les", "de", "du", "des", "un", "une", "et", "on", "a", "en", "au", "aux", "il", "elle", "est", "plus", "pas", "ne", "qui", "que", "se", "sur", "l", "d", "s", "n", "c", "j", "qu"]);

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 1 && !STOP.has(t) && !/^tok/.test(t));
}

export function seasonOf(d: Date): DatasetItem["season"] {
  const m = d.getMonth() + 1;
  if (m === 12 || m <= 2) return "hiver";
  if (m <= 5) return "printemps";
  if (m <= 8) return "ete";
  return "automne";
}

export function buildVocab(items: Pick<DatasetItem, "symptom">[], size = 256, minCount = 3): string[] {
  const c = new Map<string, number>();
  for (const it of items) for (const t of new Set(tokenize(it.symptom))) c.set(t, (c.get(t) ?? 0) + 1);
  return [...c.entries()]
    .filter(([, n]) => n >= minCount)
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
    .slice(0, size)
    .map(([t]) => t);
}

/** Noms lisibles de chaque entrée du réseau (pour l'UI du Labo). */
export function featureNames(meta: FeatureMeta): string[] {
  return [
    ...meta.vocab.map((t) => `mot:${t}`),
    ...meta.equipmentTypes.map((t) => `equipement:${t}`),
    "age_equipement",
    "historique",
    ...meta.seasons.map((s) => `saison:${s}`),
  ];
}

export function featurize(input: PredictInput, meta: FeatureMeta): number[] {
  const toks = new Set(tokenize(input.symptom));
  const v = meta.vocab.map((t) => (toks.has(t) ? 1 : 0));
  const eq = meta.equipmentTypes.map((t) => (t === (input.equipmentType ?? "inconnu") ? 1 : 0));
  const age = input.equipmentAgeYears == null ? 0 : Math.min(Math.max(input.equipmentAgeYears, 0), 25) / 25;
  const hist = Math.log1p(Math.max(input.priorHistory ?? 0, 0)) / 3;
  const season = input.season ?? seasonOf(new Date());
  const s = meta.seasons.map((x) => (x === season ? 1 : 0));
  return [...v, ...eq, age, hist, ...s];
}

/** Hash FNV-1a 32 bits — split train/test déterministe et stable entre versions. */
export function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** PRNG déterministe (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

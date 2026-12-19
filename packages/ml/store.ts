/**
 * Persistance Supabase du modèle diagnostic — SERVEUR UNIQUEMENT (clé service_role pour écrire).
 *  - saveRun()            : poids → Storage `models/diagnostic/<id>.json`, métriques → `model_runs`
 *  - loadServingModel()   : dernier run enregistré (précision recalculée ≥ seuil), repli sur le modèle embarqué
 *  - loadCollectedItems() : `dataset_items` (diagnostic) arrivés depuis le jeu fixe, anonymisés
 */
import { getServiceSupabase, getSupabase, type Json } from "@kaoly/shared";
import type { DatasetItem, ExportedModel } from "./types";
import { anonymize } from "./anonymize";
import { seasonOf } from "./features";
import { assertExportedModel, testAccuracy } from "./validate-model";
import embedded from "./model/model.json";
import testset from "./data/testset.json";

export const embeddedModel = embedded as unknown as ExportedModel;
export const FIXED_TEST = (testset as unknown as { items: DatasetItem[] }).items;
/** Un run n'est servi par /api/predict que si sa précision recalculée sur le jeu de test fixe dépasse ce seuil. */
export const SERVE_MIN_ACCURACY = 0.6;
const BUCKET = "models";

export type ServingModel = { model: ExportedModel; source: "supabase" | "embarqué"; runId: string; accuracy: number };

let cache: { at: number; value: ServingModel } | null = null;
const weightsCache = new Map<string, ExportedModel>();

export async function loadServingModel(ttlMs = 30_000): Promise<ServingModel> {
  if (cache && Date.now() - cache.at < ttlMs) return cache.value;
  const fallback: ServingModel = { model: embeddedModel, source: "embarqué", runId: embeddedModel.run.id, accuracy: embeddedModel.run.testAccuracy };
  let value = fallback;
  try {
    const sb = getSupabase();
    const { data, error } = await sb
      .from("model_runs")
      .select("id, accuracy, weights_path")
      .eq("model", "diagnostic")
      .not("weights_path", "is", null)
      .gte("accuracy", SERVE_MIN_ACCURACY)
      .order("created_at", { ascending: false })
      .limit(1);
    if (error) throw error;
    const row = data?.[0];
    if (row?.weights_path) {
      let m = weightsCache.get(row.id);
      if (!m) {
        const { data: blob, error: e2 } = await sb.storage.from(BUCKET).download(row.weights_path);
        if (e2 || !blob) throw e2 ?? new Error("poids introuvables");
        const parsed = JSON.parse(await blob.text());
        assertExportedModel(parsed);
        m = parsed;
        weightsCache.set(row.id, m);
      }
      value = { model: m, source: "supabase", runId: row.id, accuracy: Number(row.accuracy) };
    }
  } catch (e) {
    console.error("[ml] loadServingModel → repli sur le modèle embarqué :", e);
  }
  cache = { at: Date.now(), value };
  return value;
}

export type SaveRunInput = {
  model: unknown;
  params?: Record<string, unknown>;
  /** Chiffres calculés côté client (stockés pour info, jamais utilisés comme précision officielle). */
  clientMetrics?: Record<string, unknown>;
};

export async function saveRun({ model, params = {}, clientMetrics = {} }: SaveRunInput) {
  assertExportedModel(model);
  const accuracy = testAccuracy(model, FIXED_TEST);
  const id = crypto.randomUUID();
  const path = `diagnostic/${id}.json`;
  const sb = getServiceSupabase();
  const up = await sb.storage.from(BUCKET).upload(path, JSON.stringify(model), { contentType: "application/json", upsert: false });
  if (up.error) throw up.error;
  const layers = [featureDim(model), ...model.layers.map((l) => l.bias.length)].join("→");
  const { data, error } = await sb
    .from("model_runs")
    .insert({
      id,
      model: "diagnostic",
      version: model.run?.id ?? null,
      params: { ...params, layers, epochs: model.run?.epochs, labels: model.labels, datasetDemo: model.run?.datasetDemo ?? null } as Json,
      metrics: {
        testAccuracy: accuracy,
        testAccuracySource: "recalculée côté serveur sur le jeu de test fixe",
        baselineAccuracy: model.run?.baselineAccuracy ?? null,
        finalLoss: model.run?.finalLoss ?? null,
        client: clientMetrics,
      } as Json,
      n_train: model.run?.trainSize ?? null,
      n_test: FIXED_TEST.length,
      accuracy,
      weights_path: path,
    })
    .select()
    .single();
  if (error) throw error;
  cache = null;
  return { run: data, served: accuracy >= SERVE_MIN_ACCURACY };
}

function featureDim(m: ExportedModel) {
  return m.layers[0].kernel.length;
}

export async function listRuns(limit = 20) {
  const { data, error } = await getSupabase()
    .from("model_runs")
    .select("id, model, version, accuracy, n_train, n_test, params, metrics, weights_path, created_at")
    .eq("model", "diagnostic")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}

export type CollectedRow = {
  id: string; source_type: string; site: string | null; entree: string | null; label: string | null;
  features: unknown; created_at: string;
};

const parisDay = (d: Date) => d.toLocaleDateString("fr-CA", { timeZone: "Europe/Paris" });

/** Vraies lignes collectées (hors lignes de test des agents de build), avec un code panne. */
export async function loadCollectedRows(): Promise<CollectedRow[]> {
  const { data, error } = await getSupabase()
    .from("dataset_items")
    .select("id, source_type, site, entree, label, features, created_at")
    .eq("dataset", "diagnostic")
    .eq("est_test", false)
    .not("label", "is", null)
    .order("created_at", { ascending: true })
    .limit(10000);
  if (error) throw error;
  return (data ?? []) as CollectedRow[];
}

export const hasSymptom = (r: Pick<CollectedRow, "entree">) => !!r.entree && r.entree.trim().length > 0;

/**
 * Sépare les deux usages :
 *  - items : lignes AVEC symptôme → ajoutées au train du modèle symptôme → panne ;
 *  - counts : toutes les lignes collectées, avec le détail avec symptôme / contexte seul.
 * Aucun texte n'est fabriqué pour les lignes sans symptôme.
 */
export function splitCollected(rows: CollectedRow[], now = new Date()) {
  const today = parisDay(now);
  const withSym = rows.filter(hasSymptom);
  return {
    items: withSym.map(toDatasetItem),
    counts: {
      total: rows.length,
      today: rows.filter((r) => parisDay(new Date(r.created_at)) === today).length,
      withSymptom: withSym.length,
      contextOnly: rows.length - withSym.length,
      since: rows[0]?.created_at ?? null,
    },
  };
}

/** Lignes avec symptôme seulement, prêtes pour l'entraînement. */
export async function loadCollectedItems(): Promise<DatasetItem[]> {
  return splitCollected(await loadCollectedRows()).items;
}

const slugType = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
const SEASON_EN: Record<string, DatasetItem["season"]> = { winter: "hiver", spring: "printemps", summer: "ete", autumn: "automne" };

export type DatasetItemRow = Pick<CollectedRow, "id" | "source_type" | "site" | "entree" | "label" | "created_at"> & { features?: unknown };

/** Ligne dataset_items → DatasetItem d'entraînement (symptôme ré-anonymisé, contexte de write_report, test jamais modifié). */
export function toDatasetItem(r: DatasetItemRow): DatasetItem {
  const f = (r.features ?? {}) as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  return {
    id: `DI-${r.id}`,
    symptom: anonymize(r.entree ?? "").text,
    equipmentType: typeof f.equipement_type === "string" ? slugType(f.equipement_type) : "inconnu",
    equipmentAgeYears: num(f.equipement_age_ans),
    priorHistory: num(f.historique_interventions) ?? 0,
    season: (typeof f.saison === "string" && SEASON_EN[f.saison]) || seasonOf(new Date(r.created_at)),
    agency: r.site === "lyon" ? "lyon" : "idf",
    label: r.label ?? "AUTRE",
    labelCode: r.label ?? undefined,
    split: "train",
    collectedAt: r.created_at,
    sourceType: r.source_type,
  };
}

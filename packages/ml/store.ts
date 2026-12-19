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

/** Nouvelles vraies pannes (écrites par write_report) → DatasetItem d'entraînement. Le jeu de test reste fixe. */
export async function loadCollectedItems(): Promise<DatasetItem[]> {
  const { data, error } = await getSupabase()
    .from("dataset_items")
    .select("id, source_type, source_id, site, entree, label, created_at")
    .eq("dataset", "diagnostic")
    .not("entree", "is", null)
    .not("label", "is", null)
    .order("created_at", { ascending: true })
    .limit(5000);
  if (error) throw error;
  return (data ?? []).map(toDatasetItem);
}

export type DatasetItemRow = { id: string; source_type: string; site: string | null; entree: string | null; label: string | null; created_at: string };

/** Ligne dataset_items → DatasetItem d'entraînement (symptôme ré-anonymisé, test jamais modifié). */
export function toDatasetItem(r: DatasetItemRow): DatasetItem {
  return {
    id: `DI-${r.id}`,
    symptom: anonymize(r.entree ?? "").text,
    equipmentType: "inconnu",
    equipmentAgeYears: null,
    priorHistory: 0,
    season: seasonOf(new Date(r.created_at)),
    agency: r.site === "lyon" ? "lyon" : "idf",
    label: r.label ?? "AUTRE",
    labelCode: r.label ?? undefined,
    split: "train",
    collectedAt: r.created_at,
    sourceType: r.source_type,
  };
}

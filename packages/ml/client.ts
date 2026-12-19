/**
 * Helpers navigateur pour le Labo IA.
 *   const ds = await fetchLaboDataset();             // échantillon fixe réel + dataset_items collectés
 *   const { model } = await trainFull(ds, { epochs: 20, onEvent });   // import { trainFull } from "@kaoly/ml/train"
 *   const saved = await saveModelRun(model);         // poids → Storage, ligne model_runs, précision recalculée serveur
 */
import type { Dataset, ExportedModel } from "./types";

export async function fetchLaboDataset(base = ""): Promise<Dataset> {
  const r = await fetch(`${base}/api/predict/dataset`, { cache: "no-store" });
  if (!r.ok) throw new Error(`dataset : HTTP ${r.status}`);
  return r.json();
}

export type SavedRun = {
  run: { id: string; accuracy: number; n_train: number | null; n_test: number | null; weights_path: string; created_at: string };
  served: boolean;
};

export async function saveModelRun(model: ExportedModel, base = ""): Promise<SavedRun> {
  const r = await fetch(`${base}/api/predict/runs`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      model,
      params: { source: "labo-navigateur" },
      clientMetrics: { testAccuracy: model.run.testAccuracy, finalLoss: model.run.finalLoss },
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error ?? `HTTP ${r.status}`);
  return j;
}

export async function fetchRuns(base = "") {
  const r = await fetch(`${base}/api/predict/runs`, { cache: "no-store" });
  if (!r.ok) throw new Error(`runs : HTTP ${r.status}`);
  return r.json();
}

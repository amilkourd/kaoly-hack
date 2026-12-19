/**
 * predict(input) côté serveur : dernier modèle enregistré dans Supabase (model_runs + Storage models/),
 * avec repli sur le modèle embarqué (model/model.json). Utilisé par /api/predict.
 */
import type { PredictInput, Prediction } from "./types";
import { predictWith } from "./predict";
import { embeddedModel, loadServingModel } from "./store";

export { embeddedModel, loadServingModel };

export async function predict(input: PredictInput): Promise<Prediction & { source: "supabase" | "embarqué" }> {
  const s = await loadServingModel();
  return { ...predictWith(s.model, input), modelRunId: s.runId, source: s.source };
}

// Cerveau Brévane (§3 bis)
export { ask, contextFor } from "./brain";
export type { AskRequest, AskResponse, BrainSource, ContextForResponse, BrainRole } from "./brain/types";

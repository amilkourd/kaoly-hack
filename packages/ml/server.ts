/**
 * predict(input) côté serveur : modèle embarqué (model/model.json, produit par `npm run train -w packages/ml`
 * sur le dataset réel). Utilisé par /api/predict.
 */
import type { ExportedModel, PredictInput, Prediction } from "./types";
import { predictWith } from "./predict";
import embedded from "./model/model.json";

export const embeddedModel = embedded as unknown as ExportedModel;

export async function predict(input: PredictInput): Promise<Prediction> {
  return predictWith(embeddedModel, input);
}

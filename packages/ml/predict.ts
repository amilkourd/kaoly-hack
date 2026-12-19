/**
 * predict() — rejoue le modèle exporté par train() (mêmes poids, passe avant en JS pur,
 * sans TensorFlow.js : léger et rapide en serverless). Déterministe : même entrée → même sortie.
 */
import type { ExportedModel, PredictInput, Prediction } from "./types";
import { featurize } from "./features";

export function predictWith(model: ExportedModel, input: PredictInput): Prediction {
  let a = featurize(input, model.meta);
  for (const layer of model.layers) {
    const out = layer.bias.slice();
    for (let i = 0; i < a.length; i++) {
      const ai = a[i];
      if (ai === 0) continue;
      const row = layer.kernel[i];
      for (let j = 0; j < out.length; j++) out[j] += ai * row[j];
    }
    if (layer.activation === "relu") a = out.map((v) => (v > 0 ? v : 0));
    else {
      const m = Math.max(...out);
      const e = out.map((v) => Math.exp(v - m));
      const s = e.reduce((x, y) => x + y, 0);
      a = e.map((v) => v / s);
    }
  }
  const ranked = a.map((p, i) => ({ label: model.labels[i], confidence: p })).sort((x, y) => y.confidence - x.confidence);
  return { label: ranked[0].label, confidence: ranked[0].confidence, top: ranked.slice(0, 3), modelRunId: model.run.id };
}

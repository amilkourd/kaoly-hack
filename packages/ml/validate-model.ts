import type { DatasetItem, ExportedModel } from "./types";
import { featureNames } from "./features";
import { predictWith } from "./predict";

/** Vérifie la forme d'un modèle exporté (dimensions cohérentes, nombres finis). Lève une erreur sinon. */
export function assertExportedModel(m: unknown): asserts m is ExportedModel {
  const x = m as ExportedModel;
  if (!x || !x.meta || !Array.isArray(x.labels) || !Array.isArray(x.layers)) throw new Error("modèle mal formé");
  if (!Array.isArray(x.meta.vocab) || x.meta.vocab.length > 2000) throw new Error("vocabulaire invalide");
  if (x.layers.length < 1 || x.layers.length > 6) throw new Error("nombre de couches invalide");
  let inDim = featureNames(x.meta).length;
  x.layers.forEach((l, k) => {
    if (!Array.isArray(l.kernel) || l.kernel.length !== inDim) throw new Error(`couche ${k} : ${l.kernel?.length} entrées, attendu ${inDim}`);
    const out = l.bias?.length;
    if (!out || out > 512) throw new Error(`couche ${k} : biais invalide`);
    for (const row of l.kernel) {
      if (!Array.isArray(row) || row.length !== out) throw new Error(`couche ${k} : ligne de poids invalide`);
      for (const w of row) if (typeof w !== "number" || !Number.isFinite(w)) throw new Error(`couche ${k} : poids non fini`);
    }
    if (l.activation !== "relu" && l.activation !== "softmax") throw new Error(`couche ${k} : activation invalide`);
    inDim = out;
  });
  if (inDim !== x.labels.length) throw new Error("sortie ≠ nombre de labels");
}

/** Précision recalculée sur un jeu de test (fixe) : on ne fait jamais confiance au chiffre envoyé par le client. */
export function testAccuracy(model: ExportedModel, test: DatasetItem[]): number {
  return test.filter((i) => predictWith(model, i).label === i.label).length / test.length;
}

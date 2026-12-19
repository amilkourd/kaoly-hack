import type { TrainingEvent } from "./types";

/**
 * ⚠️ FACTICE — mockTrainingEvents()
 * Génère de FAUX événements d'entraînement (aucun réseau n'est entraîné).
 * Réservé aux maquettes /design et aux tests. Chaque événement porte `mock: true` ;
 * toute UI qui les affiche DOIT l'étiqueter « données factices » à l'écran.
 * En production, le Labo utilise train() qui émet les vrais événements.
 */
export function mockTrainingEvents(
  epochs = 20,
  layerSizes: number[] = [16, 12, 8, 6],
): TrainingEvent[] {
  let s = 42;
  const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const out: TrainingEvent[] = [];
  for (let e = 1; e <= epochs; e++) {
    const t = e / epochs;
    out.push({
      epoch: e,
      totalEpochs: epochs,
      loss: +(1.8 * Math.exp(-2.5 * t) + 0.15 + rnd() * 0.05).toFixed(4),
      accuracy: +(0.2 + 0.65 * (1 - Math.exp(-3 * t)) + rnd() * 0.02).toFixed(4),
      valAccuracy: +(0.18 + 0.58 * (1 - Math.exp(-3 * t)) + rnd() * 0.03).toFixed(4),
      layers: layerSizes.map((size) => ({ size, activations: Array.from({ length: size }, () => +rnd().toFixed(3)) })),
      weights: layerSizes.slice(1).map((out, i) =>
        Array.from({ length: layerSizes[i] }, () => Array.from({ length: out }, () => +((rnd() * 2 - 1) * (0.3 + t)).toFixed(3))),
      ),
      mock: true,
    });
  }
  return out;
}

export type Site = "paris" | "lyon";

export type InterventionStatus =
  | "nouveau"
  | "a_valider"
  | "planifie"
  | "en_cours"
  | "termine"
  | "probleme";

/** Contrat moteur → UI (docs/PRODUCT.md §5.5). Copie locale, l'orchestrateur alignera avec packages/ml/types.ts. */
export type TrainingEvent = {
  epoch: number;
  totalEpochs?: number;
  loss: number;
  accuracy: number;
  valAccuracy?: number;
  layers: { size: number; activations: number[] }[];
  weights: number[][][]; // [couche][neurone entrée][neurone sortie] (éventuellement échantillonné)
  inputNames?: string[];
  outputNames?: string[];
  mock?: boolean;
};

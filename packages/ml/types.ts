/**
 * Contrat @kaoly/ml — moteur d'entraînement ↔ UI (Labo IA, Console, agent vocal).
 * Voir docs/PRODUCT.md §5.5.
 */

/** Un exemple du dataset : symptôme (anonymisé) + contexte → vraie panne constatée. */
export type DatasetItem = {
  id: string;                 // ex. "INT-IDF-2024-00001"
  symptom: string;            // symptôme déclaré par le client, anonymisé
  equipmentType: string;      // ex. "chambre_froide", "lave_vaisselle" (inconnu → "inconnu")
  equipmentAgeYears: number | null;
  priorHistory: number;       // nb d'interventions antérieures sur l'équipement
  season: "hiver" | "printemps" | "ete" | "automne";
  agency: "idf" | "lyon";
  label: string;              // famille de panne constatée (ex. "FROID", "ELEC")
  labelCode?: string;         // code détaillé quand il existe (ex. "FROID-03")
  split: "train" | "test";    // jeu de test FIXE (hash déterministe de l'id)
  /** Présents pour les exemples collectés dans l'app (dataset_items), absents pour l'historique. */
  collectedAt?: string;
  sourceType?: string;
};

export type Dataset = {
  items: DatasetItem[];
  /** Compteurs réels des exemples collectés (dataset_items), renvoyés par /api/predict/dataset. */
  collected?: {
    total: number;          // vraies lignes collectées (hors tests), avec ou sans symptôme
    today: number;          // dont aujourd'hui (jour de Paris)
    withSymptom: number;    // utilisables pour symptôme → panne (ajoutées au train)
    contextOnly: number;    // aucun symptôme dans le cas : contexte + vraie panne, comptées mais pas entraînées
    since: string | null;
  };
  labels: string[];           // classes, ordre stable
  /** true = jeu construit/complété à partir du cas, affiché comme tel dans l'UI. */
  demo: boolean;
  source: string;             // description honnête de la provenance
  builtAt: string;            // ISO
};

/** Émis à chaque époque par train(). Valeurs RÉELLES du réseau en cours d'entraînement. */
export type TrainingEvent = {
  epoch: number;              // 1-based
  totalEpochs: number;
  loss: number;
  accuracy: number;           // sur le jeu d'entraînement
  valAccuracy?: number;       // sur le jeu de test fixe
  layers: { size: number; activations: number[] }[]; // activations sur un exemple témoin
  weights: number[][][];      // [couche][neurone entrée][neurone sortie] (échantillonné si trop gros)
  /** Noms des neurones affichés : entrées visibles (layers[0]) et sorties (dernière couche). */
  inputNames?: string[];
  outputNames?: string[];
  /** true UNIQUEMENT pour mockTrainingEvents() (maquettes /design, tests). */
  mock?: boolean;
};

export type ModelRun = {
  id: string;
  createdAt: string;          // ISO
  epochs: number;
  trainSize: number;
  testSize: number;
  labels: string[];
  testAccuracy: number;       // précision sur le jeu de test fixe
  baselineAccuracy: number;   // classe majoritaire, pour comparaison honnête
  finalLoss: number;
  datasetDemo: boolean;
  weightsPath?: string;       // Supabase Storage models/<id>/...
};

export type PredictInput = {
  symptom: string;
  equipmentType?: string;
  equipmentAgeYears?: number | null;
  priorHistory?: number;
  season?: DatasetItem["season"];
};

export type Prediction = {
  label: string;
  confidence: number;         // 0..1
  top?: { label: string; confidence: number }[];
  modelRunId?: string;
};

export type TrainOptions = {
  epochs: number;
  onEvent?: (e: TrainingEvent) => void | Promise<void>;
  seed?: number;
  /** Backend TF.js. Défaut "cpu" : rapide pour ce petit réseau, déterministe, et WebGL bloquait avant la 1re époque. */
  backend?: "cpu" | "webgl" | "current";
  batchSize?: number;
  learningRate?: number;
};

/** Modèle exporté (JSON) : rejoué par predict() sans TensorFlow.js. */
export type ExportedModel = {
  run: ModelRun;
  meta: { vocab: string[]; equipmentTypes: string[]; seasons: DatasetItem["season"][] };
  labels: string[];
  /** Couches denses : kernel [entrée][sortie], bias [sortie], activation. */
  layers: { kernel: number[][]; bias: number[]; activation: "relu" | "softmax" }[];
};

/* Signatures (implémentations dans les fichiers du paquet) */
export type BuildDatasetFn = () => Promise<Dataset> | Dataset;
export type TrainFn = (dataset: Dataset, opts: TrainOptions) => Promise<ModelRun>;
export type PredictFn = (input: PredictInput) => Promise<Prediction>;
export type AnonymizeFn = (text: string) => { text: string; tokens: Record<string, string> };

export * from "./types";
export { mockTrainingEvents } from "./mock";
export { anonymize } from "./anonymize";
export { featurize, featureNames, tokenize, seasonOf } from "./features";
export { predictWith } from "./predict";
// Sous-chemins (pour ne pas embarquer TF.js / le modèle partout) :
//   "@kaoly/ml/train"         → train(), trainFull()            (TF.js, navigateur ou Node)
//   "@kaoly/ml/server"        → predict() avec le modèle embarqué (serveur)
//   "@kaoly/ml/build-dataset" → buildDataset() depuis data/       (Node uniquement)
//   "@kaoly/ml/data/dataset.json", "@kaoly/ml/model/model.json"

# STATUS

## Vue d'ensemble (orchestrateur)

- Heure :
- Phase :
- Portes : BACKEND ☐ · DESIGN ☐ · validation Amil ☐ · PARCOURS ☐ · Gel ☐
- Blocages :
- Décisions qui attendent Amil :
- Prochaine action :

## Réel / Pas encore

| Fonctionnalité | Réel (vu marcher sur l'URL / le téléphone) | Pas encore |
|---|---|---|
| Import Paris + Lyon | | |
| Galerie `/design` | | |
| Console Bureau temps réel | | |
| Cockpit CEO | | |
| Labo IA + ré-entraînement | | |
| Page caméra terrain | | |
| Agent vocal (navigateur + numéro) | | |
| WhatsApp | | |
| Anonymisation | | |
| Modèle de validation (mode ombre) | | |

## ui-designer

## backend

## ml-data

- **Fait (14h10)** : contrat `packages/ml/types.ts` publié (`TrainingEvent`, `ModelRun`, `Dataset`, `DatasetItem`, `Prediction`, signatures `train` / `predict` / `anonymize` / `buildDataset`) + `mockTrainingEvents()` dans `packages/ml/mock.ts` — **FACTICE**, chaque événement porte `mock: true`, réservé à `/design` et aux tests, à étiqueter « données factices » à l'écran. Import : `import { mockTrainingEvents, type TrainingEvent } from "@kaoly/ml"`.
- **En cours** : buildDataset() sur data/, train(), /api/predict.

## voice-agent

## web-builder

## mobile-builder

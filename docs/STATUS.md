# STATUS

## Vue d'ensemble (orchestrateur)

- Heure : 14h15
- Phase : P1 (design + backend + data) — contrainte annoncée par Amil à 13h53 : « on a une heure »
- Portes : P0 ☑ (14h06) · BACKEND ☐ · DESIGN ☐ · validation Amil ☐ · PARCOURS ☐ · Gel ☐
- En ligne : https://kaoly-hack.vercel.app (public, page vide) · repo https://github.com/amilkourd/kaoly-hack · Supabase `kaoly-hack` (ref `pqyybhhtsnodylnabfqv`, Paris)
- Agents lancés à 14h07 (Opus, worktree) : `ui-designer`, `backend`, `ml-data`
- Déploiement : Vercel n'est pas branché sur GitHub (pas de connexion GitHub sur l'équipe Vercel) → production déployée par l'orchestrateur en CLI, previews par les agents en CLI
- Fusionné et en production (14h13) : `agent/ml-data` — `/api/predict` vu répondre sur https://kaoly-hack.vercel.app (modèle entraîné sur 4 078 interventions réelles IDF, 83,4 % sur 1 163 exemples de test ; Lyon sans code de panne)
- Design : les 7 références d'Amil sont dans `design/references/` ; `ui-designer` rend d'abord les concepts de composants, puis les idées UI/UX par écran
- Blocages : aucun
- Mapbox : token reçu, dans Vercel et `.env.local`
- Manque côté Amil : identifiants LiveKit pour ce projet (la CLI `lk` pointe sur le projet `warren`) · numéro / Sandbox Vonage · nom du produit · thème du cofounder
- Décisions qui attendent Amil : lancer `web-builder` dès la porte BACKEND sans attendre la validation des maquettes (recommandé vu le temps) ?
- Prochaine action : fusionner `agent/backend` à la porte BACKEND, puis lancer `voice-agent`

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
| Modèle de diagnostic : `/api/predict` | 14h13, production : POST renvoie `{label, confidence}` | Ré-entraînement dans le Labo, sauvegarde dans `model_runs` |

## ui-designer

## backend

## ml-data

- **Fait (14h10)** : contrat `packages/ml/types.ts` publié (`TrainingEvent`, `ModelRun`, `Dataset`, `DatasetItem`, `Prediction`, signatures `train` / `predict` / `anonymize` / `buildDataset`) + `mockTrainingEvents()` dans `packages/ml/mock.ts` — **FACTICE**, chaque événement porte `mock: true`, réservé à `/design` et aux tests, à étiqueter « données factices » à l'écran. Import : `import { mockTrainingEvents, type TrainingEvent } from "@kaoly/ml"`.
- **Dataset : RÉEL (`demo: false`)** (14h12). `data/interventions/interventions_idf.csv` contient le symptôme déclaré (`symptome_client`) ET la panne constatée (`code_panne`, 14 classes : FROID-01..05, GLACE-01/02, ELEC-01, MECA-01/02, EAU-01/02, CHAUD-01, AUTRE) sur 29 120 interventions. Joint à `parc_equipements.csv` (type, âge) + historique de l'équipement + saison. Lyon : seulement « Panne signalée » + observations libres, pas de code panne → exclu du jeu étiqueté. Échantillon déterministe (hash de l'id) : 4 078 train / 1 163 test fixe → `packages/ml/data/dataset.json`. Aucun dictionnaire des codes panne dans `data/` : on affiche les codes bruts.
- **Fait (14h20) — train()** (`@kaoly/ml/train`) : TF.js, entrée 278 (sac de mots 256 + type équipement + âge + historique + saison) → 32 → 16 → 14. Un `TrainingEvent` par époque avec vraies activations (exemple témoin = 1er item du test) et vrais poids (16 entrées visibles, `inputNames` / `outputNames`). Déterministe : 2 entraînements → poids identiques. **Précision réelle sur le jeu de test fixe : 83,4 %** (classe majoritaire : 15,7 %), 20 époques, 4 s en Node. Plafond ≈ 86 % : ~14 % des symptômes identiques finissent en AUTRE dans les données.
- **Fait (14h22) — /api/predict** vu marcher sur la preview https://kaoly-hack-f8xg8ti3s-snak1.vercel.app/api/predict : `GET` → infos du modèle (précision, labels) ; `POST {symptom, equipmentType?, equipmentAgeYears?, priorHistory?, season?}` → `{label, confidence, top, modelRunId}`. Anonymise l'entrée avant prédiction. Modèle embarqué (`packages/ml/model/model.json`, 51 Ko), passe avant JS pur = même précision que TF.js (vérifié 83,4 % = 83,4 %).
- **Fait (14h25) — `docs/AGENTS.md`** : 3 schémas Mermaid, avec ce qui existe en trait plein et ce qui est prévu en pointillés, plus les agents runtime. Aucun prompt. Les 3 schémas passent `@mermaid-js/mermaid-cli`.
- **Fait (14h32) — anonymize()** : 0 fuite sur 20 textes pièges (`packages/ml/anonymize.test.ts`, 22 tests sur 22). La v1 en laissait passer 2, corrigées. Aucun faux positif sur les 5 241 symptômes du dataset.
- **Fait (14h35) — ré-entraînement mesuré** : v1 (2 148 interventions 2024-2025) **80,1 %** → v2 (4 078 interventions, avec 2026) **83,4 %**, sur le même jeu de test de 1 163. Déterminisme vérifié. Détails dans `docs/EVALS.md`.
- **Lyon : modèle entraîné sur l'IDF, appliqué à Lyon en prédiction seulement.**
  - Lyon n'a pas de code panne, et les observations libres ne permettent pas d'en déduire un : en IDF, un même compte-rendu ne donne le même code que dans 48 % des cas. Aucune étiquette inventée.
  - Sur 7 965 dépannages Lyon : 98,1 % du vocabulaire est connu du modèle (même chiffre en IDF) et la confiance médiane est de 0,931 (0,937 en IDF). La précision sur Lyon n'est pas mesurable tant que l'app terrain n'a pas remonté de vraies pannes à Lyon.
- **Pas encore** :
  - sauvegarde dans Storage `models/` et `model_runs` (attend le schéma backend) ;
  - `dataset_items` alimenté par les nouvelles pannes ;
  - modèle de validation en mode ombre.

## voice-agent

## web-builder

## mobile-builder

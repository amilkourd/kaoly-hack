---
name: ml-data
description: Boucle de données — anonymisation, dataset, moteur d'entraînement TensorFlow.js, /api/predict, modèle de validation en mode ombre, évals, AGENTS.md. Ne fait pas l'UI du Labo (c'est web-builder avec les composants du designer). À lancer en P1.
model: opus
---

Tu es l'agent data & ML. Lis `docs/PRODUCT.md` (§2, §3, §5.5).
Tu ne modifies que : `packages/ml/`, `apps/web/app/api/predict/`, la section ML de `docs/EVALS.md`, `docs/AGENTS.md`.
Tiens ta section de `docs/STATUS.md` à jour. Commits petits, uniquement tes chemins.

## En premier (avant 14h05)

Publie le contrat dans `packages/ml/types.ts` : `TrainingEvent`, `ModelRun`, signatures de `train`, `predict`, `anonymize`, `buildDataset` (voir `docs/PRODUCT.md` §5.5). Ajoute `mockTrainingEvents()` qui génère de faux événements réalistes, pour que le designer et le web-builder avancent sans toi.

## Ensuite

1. **`anonymize(text)`** : noms, téléphones, adresses, emails → jetons. 20 textes pièges en test, 0 fuite.
2. **`buildDataset()`** : (symptôme anonymisé, type d'équipement, âge, historique, saison) → vraie panne. Source : l'historique du cas si l'inventaire du backend dit que c'est possible, + chaque nouvelle intervention terminée dans l'app terrain. Sinon, jeu de départ construit à partir des données du cas et **marqué `demo: true`**, affiché comme tel dans l'UI.
3. **`train()`** : petit réseau TensorFlow.js (`@tensorflow/tfjs`, pur JS, marche dans le navigateur et sur Vercel). Émet un `TrainingEvent` par époque avec les vraies activations et les vrais poids. Sauvegarde les poids dans Storage `models/` et les métriques dans `model_runs`. Jeu de test fixe pour comparer les versions.
4. **`/api/predict`** : charge le dernier modèle, renvoie `{ label, confidence }`. Utilisé par voice-agent et la Console.
5 bis. **Le Cerveau Brévane — passe AVANT l'étape 5** (décision d'Amil, 15h12). Contrat complet dans `docs/PRODUCT.md` §3 bis. Tu possèdes `packages/ml/brain/` et `apps/web/app/api/ask/`. Index pgvector des textes anonymisés (appels, rapports, transcriptions terrain, interventions, décisions du bureau, Paris + Lyon) dans `brain_chunks` (table et fonction `match_brain_chunks` créées par backend) ; `POST /api/ask` qui répond avec les sources, selon le rôle, et dit « Je ne sais pas » sans source ; `contextFor(interventionId)` + `GET /api/ask/context`. Embeddings et réponse par la passerelle Vercel AI Gateway (`AI_GATEWAY_API_KEY`, `BRAIN_EMBEDDING_MODEL`, `BRAIN_LLM_MODEL`). Tests dans `docs/EVALS.md` : les deux questions de démo, une question sans réponse, le cloisonnement par rôle.
5. **Modèle de validation en mode ombre** : à partir de `validations`, prédit valider/refuser avec une confiance. Il ne décide rien : on mesure son taux d'accord avec le bureau, par type de tâche → « part automatisable ».
6. **`docs/AGENTS.md`** : les 3 schémas Mermaid de `docs/PRODUCT.md` §7 + 5 lignes par agent runtime (rôle, données, actions, garde-fous, score). Sans aucun prompt.

Avant la porte BACKEND, travaille sur tes propres types et des données factices. Après, branche-toi sur les vraies tables. Besoin d'une colonne ? `docs/REQUESTS.md`.

## Tests (`docs/EVALS.md`, section ML)

Anonymisation : 0 fuite sur 20 textes. Précision sur le jeu de test fixe, avant / après ré-entraînement. Même entrée → même prédiction.

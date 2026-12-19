# STATUS

## Vue d'ensemble (orchestrateur)

- Heure : 14h28
- Phase : P1 → P2 — contrainte annoncée par Amil à 13h53 : « on a une heure »
- Portes : P0 ☑ (14h06) · BACKEND ☑ (14h20, smoke-rpc relancé par l'orchestrateur) · DESIGN ☐ (concepts de composants rendus à 14h26, idées UI/UX par écran en cours) · validation Amil ☐ · PARCOURS ☐ · Gel ☐
- En ligne : https://kaoly-hack.vercel.app (public) · repo https://github.com/amilkourd/kaoly-hack · Supabase `kaoly-hack` (ref `pqyybhhtsnodylnabfqv`, Paris)
- Fusionné et en production : `agent/ml-data` (×2) et `agent/backend` — `/api/predict` vu répondre en production ; 29 tests verts
- Agents en cours : `ui-designer` (étape B), `backend` (vues cockpit + CLAIMS), `ml-data` (model_runs + Storage), `voice-agent` (lancé 14h21)
- Déploiement : Vercel n'est pas branché sur GitHub → production déployée par l'orchestrateur en CLI, previews par les agents en CLI
- Vonage : clés reçues (dans `.env.local` et Vercel). Numéro US +1 201 875 1724 libre (voix) → celui de l'agent. Numéro GB déjà lié à une autre application Vonage → on n'y touche pas
- Blocages : projet LiveKit dédié — la CLI ne sait pas en créer, il faut qu'Amil se connecte à cloud.livekit.io (onglet navigateur du thread principal)
- Manque côté Amil : connexion LiveKit · nom du produit · thème du cofounder
- Décisions qui attendent Amil : retours sur les concepts de composants ; lancer `web-builder` sans attendre la validation des maquettes ?
- Prochaine action : relayer l'étape B du designer ; créer le projet LiveKit dès la connexion et envoyer les clés à `voice-agent`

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

**Réponse ml-data (14h12) : OUI, il y a des couples « symptôme déclaré → vraie panne ».** Paris : 29 120 interventions avec `symptome_client` + `code_panne` (15 codes) + `compte_rendu`. Lyon : 10 634 `Panne signalée` → `Observations` en texte libre, sans code. Détail : `docs/DATA_INVENTORY.md`. En base : `interventions.symptome / code_panne / compte_rendu`.

**Porte BACKEND franchie (14h20)** — vu marcher via la clé anon (`node supabase/seed/smoke-rpc.mjs`).

- Fait :
  - Inventaire `docs/DATA_INVENTORY.md`.
  - Schéma v1 en base (`supabase/migrations/20261219140000_schema_v1.sql`, `20261219141500_rls_functions_v1.sql`) : `sites`, `roles`, `app_config`, `clients`, `employes` (+ vue `techniciens`), `planning`, `equipements`, `interventions`, `factures`, `users`, `appels`, `messages`, `medias`, `rapports`, `validations`, `agent_actions`, `dataset_items`, `model_runs`.
  - Import Paris + Lyon (`node supabase/seed/import.mjs`, idempotent) — réconcilié : factures 31 663 Paris = 20 610 246,42 € HT, 9 661 Lyon = 6 131 615,54 € HT (identiques aux CSV) ; interventions 41 094 Paris (40 951 historiques après 326 doublons exacts du CSV + 143 planifiées), 12 989 Lyon (12 942 + 47) ; clients 4 152 / 1 229 ; équipements 21 778 / 6 802 ; planning 30 817 ; employés 160 (techniciens 65 Paris / 26 Lyon, chefs d'équipe inclus).
  - Géocodage clients via Base Adresse Nationale : 5 266 / 5 381 avec lat/lng (58 faux positifs hors zone annulés). Adresses fictives → précision rue approximative, commune juste. Techniciens : position de départ = agence (pas d'adresse dans les données).
  - RPC : `find_client`, `create_intervention`, `propose_slot`, `assign_tech`, `log_validation`, `write_report`, `add_media` (+ `demo_today()`, `distance_km()`). Chaque appel est journalisé dans `agent_actions`.
  - Types `packages/shared/database.types.ts` (générés : `node supabase/seed/gen-types.mjs`), client `getSupabase()` / `getServiceSupabase()`, constantes (`CODES_PANNE`, `CRENEAUX`, `ROLES`), normaliseurs + 7 tests Vitest (ont attrapé un bug de dates Lyon jj/mm/aaaa, corrigé et réimporté).
  - Realtime activé sur `interventions`, `validations`, `agent_actions`, `appels`, `messages`, `rapports`, `medias`, `dataset_items`, `model_runs`.
  - Storage : buckets publics `medias` et `models` (upload anon autorisé, démo).
- **Choix RLS (démo, pas de mur de connexion)** : lecture publique (anon) de toutes les tables ; aucune écriture directe anon (vérifié : refusée) ; les écritures passent par les RPC `security definer` ou par des routes serveur avec `getServiceSupabase()`. Comptes démo dans `users` (CEO, Bureau Paris, Bureau Lyon, 1 technicien par site) : le rôle se choisit en 1 clic côté app. Limite assumée : la clé anon étant publique, n'importe qui peut appeler les RPC (journalisées). RLS fine par rôle = pas encore.
- « Aujourd'hui » de la démo : `app_config.demo_today = 2026-12-02` (le planning du cas couvre 01→05/12/2026). `propose_slot` part de cette date par défaut.
- Pas encore : vues cockpit, `docs/CLAIMS.md`, RLS fine par rôle, tables v2 (devis, contrats, pièces, stock, appels Aircall), test de réconciliation automatisé.
- Bloqué : rien.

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

## ml-laya

- **Fait (≈ 15h20) — Laya fine-tuné sur Modal** (app `kaoly-laya`, GPU L4, volume `kaoly-laya-cache`) : `convaiinnovations/laya-multilingual` (mmBERT 322 M, `laya==0.6.0`) fine-tuné sur le dataset réel de ml-data. Jeu de test fixe des 1 163 : **Laya 82,7 %** (F1 macro 0,844, ECE 0,029) contre **TF.js 83,4 %** rejoué depuis `model.json` (F1 0,850, ECE 0,087). Laya perd de 0,7 point, est mieux calibré, et 3 000× plus lent (35 ms L4 contre 0,01 ms). Zéro-shot : 13,2 %. Job d'entraînement : 432 s L4 ≈ 0,10 $.
- **Benchmark** : `bash services/laya/bench/run.sh` → `services/laya/bench/results.json` (modèles × mesures, pour le Labo) + `bench/RESULTS.md`. Couvre précision, F1, rappel par code, matrice de confusion, fiabilité en 10 tranches, couverture → précision, latence, courbe d'apprentissage (300 : 36,4 % ; 1 000 : 77,7 % ; 2 000 : 82,0 % ; 3 457 : 82,7 %), test temporel (fit 2024-2025 → 81,6 % sur les lignes 2026), robustesse (21 cas : fautes de frappe Laya 6/7 contre TF.js 2/7, abréviations 5/7 contre 6/7).
- **`route` honnête : part `auto` = 0 %.** Aucun seuil ne garantit 90 % de précision, parce que la classe `AUTRE` (15,7 % du test, rappel ≈ 3 %) se mélange à toutes les confiances. Tout part en `review`. `route` / `abstain` / `prediction_set` sont calculés par notre code (le modèle encodeur ne les fournit pas ; ils viennent de `VegaAgent`, qui a été lancé puis arrêté sans résultat car trop lent).
- **Décisions du bureau** : priorité P1/P2/P3 **65,3 %** contre 52,5 % en classe majoritaire ; « pièce à commander » 74,6 % = classe majoritaire (pas prévisible depuis le symptôme).
- **Lyon** : 10 634 bons, 100 % `review` (abstention 94,2 %), aucune étiquette inventée.
- **Point d'inférence (vu marcher)** : `POST https://snakoffice--kaoly-laya-predictor-predict.us-east.modal.run` `{symptom, equipmentType?, equipmentAgeYears?, priorHistory?, season?}` → `{label, confidence, top, route, abstain, prediction_set}`. T4, scale to zero : 19 s à froid, 0,4 s à chaud. Pas branché sur `/api/predict` (ml-data / orchestrateur).
- **Pas fait** : entraînement sur les ≈ 29 000 interventions IDF, VegaAgent, TF.js réentraîné en temporel.

## voice-agent

## web-builder

## mobile-builder

# STATUS

## Vue d'ensemble (orchestrateur)

- Heure : 15h02
- Phase : P2 (production des écrans) en parallèle d'une refonte du design
- Portes : P0 ☑ · BACKEND ☑ (14h20) · DESIGN ✗ refusé par Amil (« AI slop ») → refonte par `ui-redesign` (Fable 5.2, effort xhigh), fidèle aux 7 références · validation Amil ☐ · PARCOURS ☐ · Gel ☐
- En ligne : https://kaoly-hack.vercel.app (public) · repo https://github.com/amilkourd/kaoly-hack · Supabase `kaoly-hack` (ref `pqyybhhtsnodylnabfqv`, Paris)
- Décisions d'Amil : produit **Frost**, assistant **Kelvin** (`design/BRANDING.md`) · thème clair, fond glacier (`design/assets/frost-glacier-sans-logo-4K.png`), Bricolage Grotesque, logo SVG · **interface en anglais** (données du cas laissées en français) · app terrain testée sur le simulateur iPhone · benchmark du modèle Laya entraîné
- Fusionné et en production (14h58) : `agent/ml-data` (×3), `agent/backend` (×2 : schéma, RPC, vues cockpit, `v_flux_argent`, tables v2, CLAIMS à 12 chiffres), `agent/ui-designer` (packages/ui v0 + maquettes /design, base de travail en cours de refonte) ; 30 tests verts
- Agents en cours : `ui-redesign` (Fable xhigh), `web-builder` (accueil + /bureau, puis /labo, /ceo), `mobile-builder` (Expo, simulateur iPhone 18 Pro), `voice-agent` (LiveKit projet `kaoly`), `ml-laya` (Laya sur Modal + benchmark), `backend` (write_report / add_media de bout en bout, upload medias, anonymisation)
- Arrêté : `ui-designer` (remplacé par `ui-redesign`)
- Déploiement : Vercel n'est pas branché sur GitHub → production déployée par l'orchestrateur en CLI, previews par les agents en CLI
- Blocages : aucun
- À faire avant soumission : retirer ou étiqueter clairement /design (données factices) · README final avec schéma d'orchestration · `scripts/check_submission.py`
- Prochaine action : fusionner au fil de l'eau `ui-redesign` → prévenir `web-builder` ; montrer à Amil l'étape 1 du redesign (composants à côté de leurs références)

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

- **Fait (14h20) — étape A, concepts des composants** : direction visuelle en 5 règles + concept de chaque composant dans `design/DESIGN_NOTES.md`, tirés des 7 références d'Amil (copiées dans `design/references/`). Thème **brouillon** `packages/ui/theme.draft.ts` (pas de `packages/shared/theme.ts`) exposé en variables CSS `--k-*`.
- **Fait** : 23 composants dans `packages/ui` (sans données, sans appel réseau). Page `/design/composants`, galerie `/design`, maquettes `/design/bureau` et `/design/labo` (première version, avant les idées par écran) — vues sur la preview, bandeau « Maquette — données factices » sur chaque page.
- **Labo (maquette)** : un mini-réseau est vraiment entraîné dans le navigateur, sur un jeu **factice** (`_fixtures/toy-trainer.ts`) ; `/design/composants` rejoue `mockTrainingEvents()` (278 → 32 → 16 → 14, entrée échantillonnée).
- **OpsMap** : fond Mapbox statique (`dark-v11`, sans dépendance) si `NEXT_PUBLIC_MAPBOX_TOKEN`, sinon trame + mention explicite.
- **Fait (14h40) — étape B** : idées UI/UX par écran dans `design/DESIGN_NOTES.md` + croquis `/design/bureau`, `/design/ceo`, `/design/labo`, `/design/terrain`, `/design/call` (vus sur la preview https://kaoly-hack-jecf3l597-snak1.vercel.app/design).
- **En attente** : le md d'Amil (règles de design, nom, logo, typo, **thème clair**) → bascule du thème. **Pas encore** : landing, pitch-meta-glasses.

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
- **14h50** : tables v2 importées (`contrats` 1 675, `pieces` 571 avec stock magasins, `pieces_utilisees` 9 128, `appels_aircall` 93 113). Vues cockpit en base, lisibles avec la clé anon (< 600 ms) : `v_kpi_ceo`, `v_marge_site`, `v_marge_technicien`, `v_marge_panne`, `v_marge_client`, `v_delais`, `v_utilisation_techniciens`, `v_flux_argent` (Sankey), `v_interventions_finance` (détail par intervention : historique matérialisé + interventions de l'app en direct), `v_cout_techniciens_site`. Après un ré-import : `select refresh_cockpit();` (service_role).
- **`docs/CLAIMS.md`** : 12 chiffres, chacun avec sa requête relançable et son résultat (`node supabase/seed/claims.mjs` régénère le fichier). Les chiffres 1, 6, 7 et 8 ont aussi été recalculés directement sur les CSV en Python : identiques.
- Hypothèses de marge (affichées dans CLAIMS) : coût technicien = milieu de tranche × présence ; trajet Lyon imputé à 48 min (moyenne Paris) ; marge avant frais généraux ; installations / ventes de matériel exclues de la marge (leurs coûts ne sont pas dans les données).
- **15h05** : `write_report` et `add_media` testés de bout en bout avec la clé anon (`node supabase/seed/smoke-rpc.mjs` : upload vidéo → add_media → write_report → intervention clôturée → dataset_items anonymisé, + 5 cas refusés vérifiés).
  - Upload vidéo : **upload direct avec la clé anon** dans le bucket `medias`, chemin obligatoire `interventions/<intervention_id>/<fichier>` (l'intervention doit exister), 50 Mo max, types vidéo / photo / audio uniquement (text/html refusé, chemin hors `interventions/` refusé). Pas d'écrasement (`upsert: false`). Bucket public en lecture (URL publique). Puis `add_media`, qui vérifie que le fichier existe.
  - Anonymisation (demande ml-data 14:38) : fonction SQL `anonymize_text(text)` (mêmes règles que `packages/ml/anonymize.ts` + noms connus de la base) ; `write_report` n'écrit plus que du texte anonymisé dans `dataset_items.entree` / `texte_anonymise`, plus des champs structurés dans `features` (`anonymise: true`). Le texte brut reste dans `rapports` / `interventions` (données opérationnelles), jamais dans le dataset.
  - Assistant vocal = **Kelvin** : valeur par défaut de `cree_par` (create_intervention) et de `p_agent` (find_client, propose_slot) ; les lignes existantes `agent_vocal` renommées `Kelvin`.
- **15h20** : garde-fou des tests de build. Colonne `est_test` sur `interventions`, `appels`, `messages`, `medias`, `rapports`, `validations`, `dataset_items`, `agent_actions`, posée automatiquement par trigger. **Convention : un `cree_par` / `p_agent` / `p_created_by` / `p_role` qui contient « test », ou un symptôme qui commence par « [TEST] », marque la ligne comme test** ; tout ce qui est rattaché à une intervention de test suit. Les vues cockpit (`v_interventions_finance` et tout ce qui en dépend, `v_kpi_ceo`) excluent les tests. Purge : `node supabase/seed/purge-tests.mjs` (aperçu) puis `--yes` (fichiers du bucket + `purge_tests()`, réservée à service_role) ; `mark_test(id, bool)` pour marquer à la main (service_role). Les essais du voice-agent de 14h26-14h39 sont marqués test (1 intervention, 5 appels, 7 actions), pas supprimés. Les 12 chiffres de CLAIMS ont été régénérés avec des lignes de test présentes : identiques.
- **15h20** : réconciliation automatisée `supabase/tests/reconcile.test.ts` (dans `npm test`), 5/5 verts, détail dans `docs/DATA_INVENTORY.md`. Suite complète : 35 tests verts.
- À savoir pour l'UI en anglais : les RPC lèvent des erreurs en français (« intervention inconnue: … », « créneau déjà pris: … », « fichier absent du bucket medias: … », « resultat invalide: … », « type invalide: … », « client inconnu: … »). Ne pas les afficher telles quelles ; s'appuyer sur `error.code` (`P0002` = introuvable, `P0001` = créneau pris, `22023` = valeur invalide).
- **15h35** : proposition de créneau stockée. Colonne `interventions.proposition` (jsonb, type `Proposition` dans `@kaoly/shared`). Kelvin : `create_intervention` → `propose_and_store` (n'affecte personne, l'intervention reste `a_planifier`). Console Bureau : lit `proposition` puis `accept_proposition` (affecte et enregistre la validation `valide`, ou `modifie` si technicien / date / créneau changés). Testé de bout en bout dans `smoke-rpc.mjs`.
- **15h35** : messages d'erreur des RPC en anglais, codes inchangés (`P0002` introuvable, `P0001` créneau pris / aucun créneau, `22023` valeur invalide ; constante `RPC_ERRORS`).
- Purge du 15h30 : `INT-LYO-261219-0005` déjà supprimée par le voice-agent ; 5 actions orphelines de Kelvin purgées. **Gardé volontairement** : `INT-PAR-261219-0010` (`test_mobile_builder`, planifiée, créée à 14h45, sans doute la donnée d'essai de la page caméra) et ses 2 actions — marquées test, invisibles dans le cockpit.
- Pas encore : devis, RLS fine par rôle.
- Bloqué : rien.

## ml-data

- **Fait (14h10)** : contrat `packages/ml/types.ts` publié (`TrainingEvent`, `ModelRun`, `Dataset`, `DatasetItem`, `Prediction`, signatures `train` / `predict` / `anonymize` / `buildDataset`) + `mockTrainingEvents()` dans `packages/ml/mock.ts` — **FACTICE**, chaque événement porte `mock: true`, réservé à `/design` et aux tests, à étiqueter « données factices » à l'écran. Import : `import { mockTrainingEvents, type TrainingEvent } from "@kaoly/ml"`.
- **Dataset : RÉEL (`demo: false`)** (14h12). `data/interventions/interventions_idf.csv` contient le symptôme déclaré (`symptome_client`) ET la panne constatée (`code_panne`, 14 classes : FROID-01..05, GLACE-01/02, ELEC-01, MECA-01/02, EAU-01/02, CHAUD-01, AUTRE) sur 29 120 interventions. Joint à `parc_equipements.csv` (type, âge) + historique de l'équipement + saison. Lyon : seulement « Panne signalée » + observations libres, pas de code panne → exclu du jeu étiqueté. Échantillon déterministe (hash de l'id) : 4 078 train / 1 163 test fixe → `packages/ml/data/dataset.json`. Aucun dictionnaire des codes panne dans `data/` : on affiche les codes bruts.
- **Fait (14h20) — train()** (`@kaoly/ml/train`) : TF.js, entrée **157** → 32 → 16 → 14. L'entrée compte 157 valeurs : sac de mots de 138 mots (mots vus au moins 3 fois, plafond 256), 13 types d'équipement, l'âge, l'historique et 4 saisons. *Corrigé à 14h35 : « 278 » était une erreur de ma part.* Un `TrainingEvent` par époque avec vraies activations (exemple témoin = 1er item du test) et vrais poids (16 entrées visibles, `inputNames` / `outputNames`). Déterministe : 2 entraînements → poids identiques. **Précision réelle sur le jeu de test fixe : 83,4 %** (classe majoritaire : 15,7 %), 20 époques, 4 s en Node. Plafond ≈ 86 % : ~14 % des symptômes identiques finissent en AUTRE dans les données.
- **Fait (14h22) — /api/predict** vu marcher sur la preview https://kaoly-hack-f8xg8ti3s-snak1.vercel.app/api/predict : `GET` → infos du modèle (précision, labels) ; `POST {symptom, equipmentType?, equipmentAgeYears?, priorHistory?, season?}` → `{label, confidence, top, modelRunId}`. Anonymise l'entrée avant prédiction. Modèle embarqué (`packages/ml/model/model.json`, 51 Ko), passe avant JS pur = même précision que TF.js (vérifié 83,4 % = 83,4 %).
- **Fait (14h25) — `docs/AGENTS.md`** : 3 schémas Mermaid, avec ce qui existe en trait plein et ce qui est prévu en pointillés, plus les agents runtime. Aucun prompt. Les 3 schémas passent `@mermaid-js/mermaid-cli`.
- **Fait (14h32) — anonymize()** : 0 fuite sur 20 textes pièges (`packages/ml/anonymize.test.ts`, 22 tests sur 22). La v1 en laissait passer 2, corrigées. Aucun faux positif sur les 5 241 symptômes du dataset.
- **Fait (14h35) — ré-entraînement mesuré** : v1 (2 148 interventions 2024-2025) **80,1 %** → v2 (4 078 interventions, avec 2026) **83,4 %**, sur le même jeu de test de 1 163. Déterminisme vérifié. Détails dans `docs/EVALS.md`.
- **Lyon : modèle entraîné sur l'IDF, appliqué à Lyon en prédiction seulement.**
  - Lyon n'a pas de code panne, et les observations libres ne permettent pas d'en déduire un : en IDF, un même compte-rendu ne donne le même code que dans 48 % des cas. Aucune étiquette inventée.
  - Sur 7 965 dépannages Lyon : 98,1 % du vocabulaire est connu du modèle (même chiffre en IDF) et la confiance médiane est de 0,931 (0,937 en IDF). La précision sur Lyon n'est pas mesurable tant que l'app terrain n'a pas remonté de vraies pannes à Lyon.
- **Fait (14h38) — runs enregistrés** : `POST /api/predict/runs` prend le modèle exporté par `trainFull()`, le valide, **recalcule la précision côté serveur sur le jeu de test fixe**, puis range les poids dans Storage `models/diagnostic/<id>.json` et écrit une ligne `model_runs`.
  - Deux vrais runs enregistrés via la preview : v1 (2 148 interventions 2024-2025) **80,1 %** → v2 (4 078) **83,4 %**.
  - `/api/predict` sert le dernier run Supabase avec une précision d'au moins 60 %, avec repli sur le modèle embarqué. Vu : `source: "supabase"`.
  - Un modèle mal formé est rejeté.
  - Helpers pour le Labo : `fetchLaboDataset()`, `saveModelRun()` et `fetchRuns()` dans `@kaoly/ml/client`.
- **Fait (14h38) — dataset du Labo** : `GET /api/predict/dataset` = échantillon fixe réel + les `dataset_items` (diagnostic) écrits par `write_report`.
  - Les exemples collectés sont anonymisés et ajoutés au train ; le jeu de test reste fixe.
  - Compteurs réels `collected.total` et `collected.today` (jour de Paris). **Aujourd'hui : 0**, parce qu'aucun rapport n'a encore été écrit dans l'app (`rapports` = 0).
  - Conversion des lignes testée (Vitest).
- **Pas encore** :
  - modèle de validation en mode ombre.

## voice-agent

**Kelvin en ligne (15h50)** — LiveKit Agents (Node) sur LiveKit Cloud, projet `kaoly-hu3e55jb` (id `p_5qs6jc4u3y6`), agent `CA_d9D4cxdo4Esq`, eu-central (jamais `warren`). Preview `/call` : https://kaoly-hack-rmmxrlsie-snak1.vercel.app/call

- **Parcours (décision 15h20)** : Kelvin ne réserve pas. `find_client` → confirmation de l'adresse → `diagnose` (/api/predict, symptôme passé en français) → `create_intervention` (avec `p_panne_predite` + `p_confiance` de l'appel) → `propose_and_store` (proposition stockée dans `interventions.proposition`, statut `a_planifier`, personne affecté), annoncée « notre équipe de Lyon confirmera ». La Console accepte via `accept_proposition`. `assign_tech` retiré.
- **Vu marcher (15h45, en texte via `lk.chat`, pas au micro)** contre l'agent déployé, en anglais puis en français : ouverture du guide de marque, client trouvé (désambiguïsation des 2 Pausa Café Lyon 5e), intervention créée (FR : FROID-01 0,71), proposition « mercredi 2 décembre, 8 h-10 h » stockée, statut `a_planifier`, transcription dans `appels` liée. Essais en room `test-…` → `'Kelvin test'`, lignes `est_test`, puis purgées.
- **Pas vérifié** : un appel au micro (STT Deepgram nova-3 `multi`, audio navigateur), la voix anglaise (voix Gradium Lilou fr-FR, langue non forcée), un appel téléphonique.
- **Numéro (option A), configuré 15h40** :
  - État initial du +1 201 875 1724 : aucune application, aucun renvoi voix (`voiceCallbackType` vide). Retour arrière = remettre ces champs à vide (`/number/update`).
  - Vonage : `voiceCallbackType=sip`, `voiceCallbackValue=sip:+12018751724@5qs6jc4u3y6.sip.livekit.cloud` (API Numbers). Numéro GB +44 7451 278808 et son application `ab04725b…` : non touchés (vérifié après coup).
  - LiveKit : trunk entrant `ST_Zxi2QZDaTeJ9` (numéros `+12018751724` / `12018751724`, sans authentification ni filtre d'IP — démo), règle de dispatch `SDR_8bmyk4ch8jAg` (room individuelle `tel-_<appelant>_…`), Kelvin rejoint par dispatch automatique ; canal `telephone` dans `appels`.
  - À tester par Amil : appeler le +1 201 875 1724 → Kelvin doit dire « Hi, I'm Kelvin… ». Si ça sonne dans le vide : `lk sip inbound list` + logs de l'agent ; si Vonage refuse le SIP, passer par une application Vonage (NCCO `connect` sip).
- Modèles LiveKit Inference (aucune autre clé) : STT `deepgram/nova-3` (multi), LLM `google/gemini-3.5-flash`, TTS `gradium/default` voix Lilou. Redéployer : `services/voice-agent/deploy.sh`. Tests : `node services/voice-agent/src/smoke-tools.ts`, `node services/voice-agent/src/e2e-chat.ts x "phrase 1" "phrase 2" …`.
- Pas encore : 20 scénarios `docs/EVALS.md` (point 4), WhatsApp (point 5), 10 appels simultanés.

## web-builder

_15h20 · branche `agent/web-builder` · preview https://kaoly-hack-q59aepfg8-snak1.vercel.app_

- **Fait (vu marcher sur la preview)** :
  - `/` : page d'entrée sans connexion, choix du rôle (Paris office / Lyon office / CEO) en 1 clic → `/bureau?role=…`. Ne liste que les écrans qui existent (pas de lien mort) : /labo, /ceo, /call seront ajoutés à leur arrivée.
  - `/bureau` : file « Incoming requests » (demandes Kelvin/WhatsApp ouvertes) + table des 39 interventions planifiées du 2 déc. 2026 (`demo_today()`), Paris + Lyon, en direct (Realtime `interventions` : INSERT, UPDATE et DELETE appliqués sans recharger). Une intervention créée par `create_intervention` est apparue en ~1 s avec le badge « live ».
  - « Possible cause » : prédiction stockée si Kelvin l'a enregistrée, sinon appel réel à `POST /api/predict` sur le symptôme, libellé « Computed now … Not stored ». Mention Lyon (pas de code de panne).
  - Validation en 1 clic (bouton ou touche V) → RPC `log_validation` : ligne vue dans `validations` (decision, duree_sec, role, site, avant). Refus → `rejete`. Lecture seule sur l'autre ville selon le rôle.
  - « Suggest a technician » → `propose_slot` ; « Assign … » → `assign_tech` : l'intervention passe au planning du jour.
  - Fiche : signalement client / cause possible / constat sur site (rapports), timeline réelle, transcription d'appel (`appels.transcript`) + actions des agents (`agent_actions`), médias si présents.
  - OpsMap (fond Mapbox) : interventions du jour + technicien de la fiche, tracé base → client, distance à vol d'oiseau (libellée comme telle).
  - Planning (PlanningGrid) des techniciens au travail ce jour-là, glisser-déposer → `assign_tech`.
  - Lignes de test supprimées après vérification.
- **Pas encore** : modifier une intervention (bouton « dicter » non affiché tant qu'il n'a pas d'effet) ; avis du modèle de validation (mode ombre) : aucune donnée ; /labo ; /ceo.
- **Bloqué** : rien. Libellés internes des composants encore en français (voir REQUESTS).

## mobile-builder

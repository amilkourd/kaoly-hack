# AGENTS — schémas d'orchestration

Trois schémas, sans aucun prompt :

- **A.** comment l'équipe et les agents IA ont construit le produit ;
- **B.** comment le produit tourne ;
- **C.** la boucle de données.

Légende : un **trait plein** veut dire « en service et vu marcher ». Un **trait pointillé** marqué « prévu » veut dire « pas encore ». Les limites de vérification sont écrites dans les nœuds ; le détail est dans `docs/STATUS.md`, tableau « Réel / Pas encore ».

---

## A. Comment on a construit

```mermaid
flowchart LR
  AMIL["Amil<br/>décisions produit,<br/>références visuelles"]
  ORCH["Orchestrateur<br/>Fable sur T3 Code<br/>ordre, fusion dans main,<br/>déploiement production"]
  REQ[("docs/REQUESTS.md<br/>docs/STATUS.md")]
  IMG["Concepts d'écran<br/>GPT Image 2.5<br/>d'après les références"]
  CRIT["Critique design<br/>Fable"]
  AMIL --> ORCH
  AMIL --> IMG

  subgraph WT["Agents Opus, un worktree et une branche agent/* chacun"]
    BE["backend<br/>schéma Supabase Paris + Lyon,<br/>vues cockpit, index du Cerveau"]
    ML["ml-data<br/>dataset, TF.js, /api/predict,<br/>Cerveau /api/ask"]
    VO["voice-agent<br/>Kelvin LiveKit, WhatsApp"]
    WB["web-builder<br/>Console, Cockpit, Brain, Map"]
    UI["ui-designer<br/>remplacé"]
    MB["mobile-builder<br/>remplacé"]
  end

  subgraph FB["Agents Fable 5.2"]
    UR["ui-redesign<br/>thème, primitives"]
    TR["terrain-redesign<br/>app terrain /terrain"]
  end

  LAYA["ml-laya<br/>benchmark Laya sur Modal"]

  ORCH -- "brief + worktree" --> BE & ML & VO & WB & LAYA
  ORCH -- "brief + worktree" --> UR & TR
  UI -. "remplacé par" .-> UR
  MB -. "remplacé par" .-> TR
  IMG --> UR
  UR -- "composants packages/ui" --> WB
  CRIT -- "critiques, 3 tours" --> WB
  WB --> CRIT
  BE -- "schéma + types publiés" --> ML & VO & WB & TR
  ML -- "dataset + jeu de test fixe" --> LAYA
  ML -- "contrat TrainingEvent, /api/ask" --> WB & VO
  BE & ML & VO & WB & UR & TR & LAYA -- "demandes hors périmètre" --> REQ
  REQ --> ORCH
  ORCH -- "merge + vercel deploy --prod" --> PROD["kaoly-hack.vercel.app"]
  VER["verifier<br/>lecture seule : barème,<br/>chiffres, honnêteté"] -.-> ORCH
  PROD -.-> VER
```

Comment on travaille :

- Chaque agent ne modifie que ses propres chemins.
- Un besoin hors périmètre devient une ligne dans `docs/REQUESTS.md`.
- Seul l'orchestrateur fusionne dans `main` et déploie en production.
- Chaque agent vérifie son travail sur une preview Vercel de sa branche.
- `ui-designer` et `mobile-builder` ont été arrêtés, puis remplacés par `ui-redesign` et `terrain-redesign`.

---

## B. Comment le produit tourne

```mermaid
flowchart LR
  CLIENT(("Client"))
  VA["Kelvin, agent vocal LiveKit<br/>Gemini 3.5 Flash<br/>navigateur /call + numéro,<br/>appel téléphonique vu par Amil"]
  WA["WhatsApp Vonage<br/>code en ligne,<br/>aucun message réel : prévu"]
  PRED["/api/predict<br/>réseau TF.js 157→32→16→14"]
  ASK["Cerveau /api/ask<br/>brain_chunks : 54 085 textes"]
  DB[("Supabase<br/>Paris + Lyon")]
  BUR["Console /bureau<br/>valide la proposition"]
  TER["App terrain /terrain<br/>vidéo + vraie panne<br/>vue sur preview, pas sur iPhone"]
  CEO["Cockpit /ceo"]
  MAP["Carte /map"]
  VAL["Modèle de validation<br/>mode ombre : prévu"]

  CLIENT -- "appel" --> VA
  CLIENT -.-> WA
  VA -- "diagnose" --> PRED
  VA -- "create_intervention,<br/>propose_and_store" --> DB
  VA -. "ask_memory : actif,<br/>pas encore vu servir" .-> ASK
  WA -.-> DB
  DB -- "realtime" --> BUR
  BUR -- "accept_proposition" --> DB
  BUR -- "questions" --> ASK
  CEO -- "questions chiffres" --> ASK
  ASK -- "lit" --> DB
  DB --> TER
  TER -- "rapport + vraie panne" --> DB
  DB --> CEO
  DB --> MAP
  BUR -.-> VAL

  classDef prevu stroke-dasharray: 5 5,color:#666
  class WA,VAL prevu
```

---

## C. La boucle de données

```mermaid
flowchart LR
  HIST["Historique réel IDF<br/>symptôme → code panne"]
  LY["Lyon : sans code panne,<br/>prédiction seulement"]
  NEW["Vraies pannes de l'app terrain<br/>write_report → dataset_items<br/>0 hors tests à ce jour"]
  VB["Validations du bureau<br/>0 ligne : prévu"]
  AN["Anonymisation<br/>0 fuite sur 20 pièges"]
  DS[("Dataset<br/>4 078 train / 1 163 test fixe")]
  TR["train TF.js<br/>déterministe"]
  RUNS[("model_runs + Storage models/<br/>4 versions")]
  DIAG["Modèle diagnostic<br/>v1 80,1 % → v2 83,4 %"]
  LAYA["Laya fine-tuné, comparaison<br/>83,6 % / 84,3 %"]
  SRC["Textes : interventions, rapports,<br/>appels, médias, décisions"]
  BRAIN[("brain_chunks<br/>54 085 / 54 085 indexés")]
  ASK["/api/ask<br/>réponse avec sources<br/>ou Je ne sais pas"]
  VAL["Modèle validation<br/>mode ombre : prévu"]

  HIST --> AN
  NEW --> AN
  VB -.-> AN
  AN --> DS --> TR --> RUNS --> DIAG
  DS --> LAYA
  DIAG -- "prédiction" --> LY
  SRC --> AN
  AN --> BRAIN --> ASK
  VB -.-> VAL

  classDef prevu stroke-dasharray: 5 5,color:#666
  class VB,VAL prevu
```

---

## Agents d'exécution (ceux qui tournent dans le produit)

### Kelvin, agent vocal : en service

- **Rôle** : il prend l'appel, identifie le client, qualifie la panne, crée l'intervention et propose un créneau. Pour un appel de statut, il dit où en est l'intervention.
- **Données lues** : clients, équipements et interventions dans Supabase, plus le diagnostic de `/api/predict`.
- **Outils** : `find_client`, `list_equipements`, `diagnose`, `create_intervention`, `propose_and_store` et `intervention_status`. `ask_memory` (le Cerveau) est **actif par configuration, mais n'a encore jamais été vu appelé** dans les logs.
- **Modèles** :
  - STT Deepgram nova-3 ;
  - TTS Gradium, avec une voix qui suit la langue de l'appelant ;
  - LLM : **Gemini 3.5 Flash seul**, via Vercel AI Gateway (version en production lue dans les logs de l'agent, STATUS `voice-agent`) ;
  - WhatsApp : Gemini 3.5 Flash aussi.
- **Garde-fous** :
  - **Kelvin ne réserve pas.** Il propose un créneau ; c'est le bureau qui valide dans la Console (`accept_proposition`).
  - Il n'invente pas la position du technicien.
  - Les appels de test sont marqués `est_test` et exclus des chiffres.
- **Score** :
  - Vu marcher en texte : client trouvé, intervention créée, proposition stockée. Kelvin rejoint la room en 250 ms.
  - Appel téléphonique au +1 201 875 1724 : vu marcher par Amil.
  - Pas encore mesurés : les 22 évals de `docs/EVALS.md`.

### Cerveau Brévane (`/api/ask`) : en service

- **Rôle** : la mémoire de l'entreprise. Une question en langage naturel reçoit une réponse avec ses sources, Paris et Lyon.
- **Données lues** :
  - 54 085 textes anonymisés indexés dans `brain_chunks` ;
  - lecture directe de l'historique de l'équipement et du client de la fiche (`context_for`, `interventions`, `rapports`, `medias`) ;
  - pour le CEO, les vues du cockpit.
- **Actions** : il répond, c'est tout. Il n'écrit rien d'autre que l'index (textes encore absents de l'index, au moment de la question).
- **Garde-fous** :
  - Il répond uniquement à partir des sources passées, avec citations. Sans source au-dessus du seuil mesuré (0,47) : `known: false` et « Je ne sais pas ».
  - Accès par rôle : un bureau ne voit que son site, jamais les marges. Kelvin a les mêmes droits qu'un bureau, et sa réponse est courte, sans identifiant.
  - Pas de code panne brut dans les réponses, et aucun chiffre calculé par le modèle.
- **Score** (`docs/EVALS.md`) :
  - 5 cas de démo et 6 cas de fiche, tous passés, dont le refus des marges pour un bureau et « Je ne sais pas » hors sujet ;
  - 16 chiffres sur 16 de la réponse sur la marge de Lyon identiques à `docs/CLAIMS.md` ;
  - séparation mesurée : questions avec réponse ≥ 0,575, hors sujet ≤ 0,395.

### Modèle diagnostic (`/api/predict`) : en service

- **Rôle** : à partir du symptôme décrit par le client, proposer la famille de panne parmi 14 codes.
- **Données lues** :
  - le symptôme anonymisé ;
  - le type d'équipement et son âge ;
  - l'historique de l'équipement ;
  - la saison.

  Il a été entraîné sur l'historique réel d'Île-de-France (`interventions_idf.csv` joint à `parc_equipements.csv`).
- **Actions** : renvoie `{ label, confidence }`. Il sert la dernière version enregistrée dans `model_runs` (4 versions), et revient au modèle embarqué en cas de souci.
- **Garde-fous** :
  - la précision de chaque version est recalculée côté serveur sur le jeu de test fixe ;
  - même entrée, même sortie ;
  - Lyon est en prédiction seulement : il n'a pas de code panne, donc aucune étiquette n'est inventée.
- **Score** : 83,4 % sur 1 163 interventions jamais vues, contre 15,7 % en répondant toujours la classe la plus fréquente. Hors AUTRE : 98,3 % (`services/laya/bench/RESULTS.md`).

### Laya multilingue : comparaison, pas en production

- **Rôle** : un deuxième modèle, mesuré sur le même jeu de test pour comparer au réseau TF.js.
- **Résultats** (`services/laya/bench/RESULTS.md`) :

| Version | Précision |
|---|---|
| Sans entraînement | 13,2 % |
| Fine-tuné sur les 4 078 exemples | 83,6 % |
| Fine-tuné sur toutes les interventions IDF étiquetées hors test | 84,3 % |

- **Coût** :
  - latence médiane de 35,6 ms sur GPU Modal L4, contre 0,01 ms pour le réseau TF.js ;
  - entraînement d'environ 0,095 $ et 0,194 $ sur Modal.
- **Garde-fous** : le point d'inférence tourne sur CPU et s'arrête quand personne ne l'appelle. `/api/predict` continue de servir le réseau TF.js.

### Anonymiseur : en service

- **Rôle** : remplacer les noms, téléphones, adresses et emails par des jetons, avant le dataset, l'index du Cerveau et chaque question.
- **Score** : 0 fuite sur 20 textes pièges (`packages/ml/anonymize.test.ts`), et aucun faux positif sur les 5 241 symptômes du dataset.

### Modèle de validation (mode ombre) : prévu

- **Rôle** : prédire si le bureau va valider ou refuser, sans rien décider.
- **État** : non mesurable aujourd'hui, la table `validations` est vide. Le seuil pour le mesurer est écrit dans `docs/EVALS.md`.

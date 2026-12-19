# AGENTS — schémas d'orchestration

Trois schémas, sans aucun prompt :

- **A.** comment l'équipe et les agents IA ont construit le produit ;
- **B.** comment le produit tourne ;
- **C.** la boucle de données.

Légende : un **trait plein** veut dire « existe et a été vu marcher ». Un **trait pointillé** marqué « prévu » veut dire « pas encore en service ».

---

## A. Comment on a construit

```mermaid
flowchart LR
  AMIL["Amil<br/>décisions produit"]
  ORCH["Orchestrateur<br/>Fable sur T3 Code<br/>ordre, fusion dans main,<br/>déploiement production"]
  REQ[("docs/REQUESTS.md<br/>docs/STATUS.md")]
  AMIL --> ORCH

  subgraph WT["Agents Opus, un worktree et une branche agent/* chacun"]
    UI["ui-designer<br/>composants, maquettes /design"]
    BE["backend<br/>schéma Supabase Paris + Lyon,<br/>seul à toucher supabase/"]
    ML["ml-data<br/>dataset, TF.js, /api/predict"]
    VO["voice-agent<br/>LiveKit + WhatsApp"]
    WB["web-builder<br/>Console, Cockpit, Labo"]
    MB["mobile-builder<br/>page caméra Expo"]
  end

  ORCH -- "brief + worktree" --> UI & BE & ML
  ORCH -- "après la porte BACKEND" --> VO
  ORCH -- "après validation des maquettes" --> WB & MB
  UI & BE & ML & VO & WB & MB -- "demandes hors périmètre" --> REQ
  REQ --> ORCH
  BE -- "schéma + types publiés" --> ML & VO & WB & MB
  UI -- "composants packages/ui" --> WB & MB
  ML -- "contrat TrainingEvent" --> WB
  UI & BE & ML & VO & WB & MB -- "branche poussée" --> ORCH
  ORCH -- "merge + vercel deploy --prod" --> PROD["kaoly-hack.vercel.app"]
  VER["verifier<br/>lecture seule, barème,<br/>chiffres, honnêteté"] -.->|"au gel"| ORCH
  PROD -.-> VER
```

Comment on travaille :

- Chaque agent ne modifie que ses propres chemins.
- Un besoin hors périmètre devient une ligne dans `docs/REQUESTS.md`. L'orchestrateur la valide et la confie au bon agent.
- Seul l'orchestrateur fusionne dans `main` et déploie en production.
- Chaque agent vérifie son travail sur une preview Vercel de sa branche, pas en local.

---

## B. Comment le produit tourne

```mermaid
flowchart LR
  CLIENT(("Client"))
  VA["Agent vocal LiveKit<br/>navigateur + numéro<br/>(prévu)"]
  WA["WhatsApp Vonage<br/>(prévu)"]
  API["/api/predict<br/>en service"]
  ANON["anonymize()<br/>noms, téléphones,<br/>adresses, emails"]
  DIAG["Modèle diagnostic<br/>TF.js 157→32→16→14<br/>83,4 % sur 1 163 tests"]
  DB[("Supabase<br/>Paris + Lyon")]
  BUR["Console Bureau<br/>(prévu)"]
  VAL["Modèle validation<br/>mode ombre (prévu)"]
  TER["App terrain Expo<br/>vidéo + vraie panne (prévu)"]
  CEO["Cockpit CEO<br/>(prévu)"]

  CLIENT -.-> VA & WA
  VA -. "symptôme" .-> API
  API --> ANON --> DIAG
  DIAG -- "label + confiance" --> API
  VA -. "créer intervention" .-> DB
  DB -. "realtime" .-> BUR
  BUR -. "décision du bureau" .-> VAL
  DB -.-> TER
  TER -. "vraie panne" .-> DB
  DB -.-> CEO

  classDef prevu stroke-dasharray: 5 5,color:#666
  class VA,WA,BUR,VAL,TER,CEO prevu
```

---

## C. La boucle de données

```mermaid
flowchart LR
  HIST["Historique réel IDF<br/>interventions_idf.csv<br/>symptôme → code panne<br/>+ parc_equipements.csv"]
  LY["Lyon : 7 965 dépannages<br/>sans code panne :<br/>prédiction seulement,<br/>précision non mesurable"]
  NEW["Nouvelles vraies pannes<br/>app terrain (prévu)"]
  VB["Validations du bureau<br/>(prévu)"]
  AN["anonymize()"]
  DS[("Dataset<br/>4 078 train / 1 163 test fixe<br/>demo: false")]
  TR["train() TF.js<br/>déterministe, 20 époques<br/>1 TrainingEvent par époque"]
  DIAG["Modèle diagnostic<br/>v1 80,1 % → v2 83,4 %<br/>classe majoritaire : 15,7 %"]
  VAL["Modèle validation<br/>mode ombre (prévu)"]
  STO[("Storage models/<br/>+ model_runs (prévu)")]
  AUTO["Part automatisable<br/>mesurée (prévu)"]

  HIST --> AN --> DS --> TR --> DIAG
  DIAG -- "prédiction" --> LY
  NEW -.-> AN
  VB -.-> AN
  TR -.-> VAL
  TR -.-> STO
  DIAG & VAL -.-> AUTO

  classDef prevu stroke-dasharray: 5 5,color:#666
  class NEW,VB,VAL,STO,AUTO prevu
```

---

## Agents d'exécution (ceux qui tournent dans le produit)

### Modèle diagnostic : en service

- **Rôle** : à partir du symptôme décrit par le client, proposer la famille de panne parmi 14 codes : FROID-01 à 05, GLACE-01/02, ELEC-01, MECA-01/02, EAU-01/02, CHAUD-01 et AUTRE.
- **Données lues** :
  - le symptôme anonymisé ;
  - le type d'équipement et son âge ;
  - le nombre d'interventions antérieures sur l'équipement ;
  - la saison.

  Il a été entraîné sur l'historique réel d'Île-de-France (`interventions_idf.csv` joint à `parc_equipements.csv`).
- **Actions** : renvoie `{ label, confidence, top }` via `POST /api/predict`. Il ne crée rien et ne modifie rien.
- **Garde-fous** :
  - l'entrée est anonymisée avant la prédiction ;
  - le résultat est déterministe : même entrée, même sortie ;
  - la confiance est toujours renvoyée, et c'est le bureau qui décide.
- **Score** : 83,4 % de précision sur un jeu de test fixe de 1 163 interventions réelles, contre 15,7 % en répondant toujours la classe la plus fréquente. Le plafond est d'environ 86 %, parce que dans les données environ 14 % des mêmes symptômes finissent classés AUTRE.

### Anonymiseur : en service, dans `/api/predict` et `buildDataset()`

- **Rôle** : remplacer les noms, téléphones, adresses et emails par des jetons (`[NOM_1]`, `[TEL_1]`…) avant tout stockage ou entraînement.
- **Données lues** : du texte libre (symptômes, transcriptions).
- **Actions** : renvoie le texte anonymisé et la table des jetons, qui n'est jamais stockée avec le dataset.
- **Garde-fous** : il tourne sur chaque entrée de `/api/predict` et sur chaque item du dataset.
- **Score** : 0 fuite sur 20 textes pièges (`packages/ml/anonymize.test.ts`), et aucun faux positif sur les 5 241 symptômes du dataset.

### Agent vocal : prévu (voice-agent)

- **Rôle** : prendre l'appel du client, qualifier la panne et créer l'intervention.
- **Données lues** : les clients et le parc dans Supabase, plus `/api/predict`.
- **Actions** : créer une intervention et proposer un créneau.
- **Garde-fous** : il ne promet ni prix ni délai hors grille, et il transfère à un humain s'il a un doute.
- **Score** : voir `docs/EVALS.md`, section Voix.

### Modèle de validation (mode ombre) : prévu

- **Rôle** : prédire si le bureau va valider ou refuser.
- **Données lues** : la table `validations`.
- **Actions** : aucune. Il ne décide rien ; on mesure seulement son taux d'accord avec le bureau, par type de tâche.
- **Garde-fous** : le mode ombre est permanent dans cette version.
- **Score** : le taux d'accord, quand il aura été mesuré.

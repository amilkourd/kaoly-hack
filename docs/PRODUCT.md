# [NOM] — Product doc, Kaoly Hackathon (19 déc. 2026) — v2

> Doc de référence pour les agents Claude Code et pour nous deux.
> Chaque agent lit ce fichier en entier avant de commencer, puis ne touche qu'à ses dossiers.
> `[NOM]` = le naming que le cofounder sort avant 13h45. D'ici là, on code avec `[NOM]`.

---

## 0. Le cas en 6 lignes

- Boîte française **fictive** de réparation frigorifique, construite sur de vrais audits.
- Elle fait du chiffre mais **perd de l'argent à cause de la complexité opérationnelle**.
- **Paris** = activité historique. **Lyon** = boîte rachetée, jamais intégrée.
- Paris et Lyon ont **des formats de données différents**.
- Procédure spéciale : **interdiction d'embaucher et de licencier**.
- Le jury veut qu'on **réinvente le fonctionnement de la boîte**, pas un outil d'audit, pas un chatbot. **Il vérifie nos chiffres contre les données du cas.**

Données : repo public du cas (lien Builder Base / groupe WhatsApp). Première tâche de l'agent Backend : `docs/DATA_INVENTORY.md`.

---

## 1. Le barème, et comment on le joue

| Critère | Poids | Ce qui le prouve chez nous | Responsable |
|---|---|---|---|
| **Démo + vente au CEO** | **35 %** | Démo 3 min sur l'URL déployée + appel live du jury + offre chiffrée | Amil |
| Valeur business (pas un chatbot) | ? | Chaque écran répond à un problème du cas, chiffré en € ou en heures à partir des données | Amil + Backend |
| Créativité / ambition | ? | Boucle de données : chaque appel, chaque intervention filmée, chaque validation du bureau entraîne nos modèles → à terme des agences entièrement automatisées à l'étranger | Amil |
| Architecture du workflow IA | ? | `AGENTS.md` : 3 schémas (build, runtime, boucle de données) | Agent Data/ML + Amil |
| Code | ? | Monorepo propre, tests qui passent, README | Tous |

**Avant 13h45 : demander aux orgas les poids des 4 autres critères.**

### Les 5 livrables (deadline 17h30, on soumet à 17h15)

- [ ] Repo GitHub **public**
- [ ] URL déployée Vercel (le dashboard web). **Localhost = éliminé.**
- [ ] Lien démo sur Google Drive (vidéo + deck PDF)
- [ ] `AGENTS.md` : orchestration des agents, flowcharts, **sans les prompts**
- [ ] Offre chiffrée / contrat pour le CEO

### Règle d'or

**On ne dit rien qu'on ne peut pas prouver.** Chaque chiffre du pitch est dans `docs/CLAIMS.md` avec sa requête SQL. Ce qui relève de la vision (lunettes Meta, agences automatisées à l'étranger) est présenté **comme la suite**, pas comme fait. Tableau « Réel / Pas encore » tenu à jour (§8).

---

## 2. La thèse produit

**La phrase :** [NOM] fait tourner Paris et Lyon comme une seule entreprise sans embaucher personne, et chaque journée de travail rend l'entreprise un peu plus automatique.

**Deux étages :**
1. **Aujourd'hui (ce qu'on montre marcher)** : un agent prend les appels et les WhatsApp, une base unique Paris + Lyon, une app terrain pour les techniciens, un dashboard pour le bureau et le CEO.
2. **La boucle de données (ce qui fait la différence)** : tout ce qui se passe est capté, anonymisé et transformé en données d'entraînement :
   - **Appels** → symptôme déclaré par le client ;
   - **Vidéo terrain + rapport** → la vraie panne trouvée par le technicien ;
   - le couple « symptôme → vraie panne » ré-entraîne le **modèle de diagnostic** (l'agent pose les bonnes questions et envoie le bon technicien avec la bonne pièce) ;
   - **Validations du bureau** (interventions, devis, factures, contrats) → entraînent un **modèle de validation** qui tourne d'abord en mode ombre, puis valide seul ce dont il est sûr ;
   - **À terme** : ouvrir une agence à l'étranger avec ces modèles, quasiment sans bureau.

**Pourquoi ça répond au cas :**

| Problème du cas | Ce que fait [NOM] |
|---|---|
| Deux systèmes, deux formats | Une base unique, Paris + Lyon importés et normalisés |
| Pas rentable à cause de la complexité | Les agents absorbent l'admin (appels, planning, rapports) → plus d'interventions facturées par technicien |
| Interdiction d'embaucher | On augmente la capacité sans headcount |
| Interdiction de licencier | Personne n'est remplacé : le bureau passe de la saisie à la validation, et ses validations deviennent un actif (données d'entraînement) |
| Le CEO ne voit rien | Cockpit : marge par ville, par technicien, par type de panne |

**Rôles et droits :**

| Rôle | Outil | Droits |
|---|---|---|
| CEO | Dashboard web : Cockpit + Labo IA + Admin | Tout |
| Bureau (Paris, Lyon) | Dashboard web : Console | Sa ville en écriture, l'autre en lecture |
| Technicien | App native mobile | Ses interventions du jour |
| Client | Numéro / WhatsApp | Ses demandes |

Les permissions + le journal de chaque action d'agent + l'anonymisation = la réponse à « et la sécurité / le RGPD ? ».

---

## 3. Le parcours phare (la démo)

1. Un juré appelle le numéro (ou écrit sur WhatsApp) : « ma chambre froide ne descend plus en dessous de 8 °C ».
2. L'agent vocal qualifie, retrouve le client (Paris **ou** Lyon), pose les questions que le modèle de diagnostic juge utiles, prédit la panne probable, crée l'intervention.
3. L'intervention arrive **en direct** dans la Console Bureau avec la panne prédite et le score de confiance. Le bureau valide en un clic (et cette validation est enregistrée comme donnée d'entraînement).
4. Le technicien la reçoit dans l'app, filme l'équipement ; l'app joint automatiquement l'historique de la machine, l'appel, la météo, l'heure. Il dicte la vraie panne → rapport + facture prêts.
5. Dans le **Labo IA**, le couple « symptôme → vraie panne » arrive dans le dataset ; on clique « ré-entraîner » → le réseau de neurones s'anime, la précision du modèle bouge.
6. Le CEO voit la marge de l'intervention et le compteur « heures d'admin libérées ».

**Ce qui n'est pas fini à 15h sort de la démo.**

---

## 3 bis. Le Cerveau Brévane (second brain) — priorité depuis 15h12

Décision d'Amil (19 déc., 15h12) : le Cerveau passe **avant** le modèle de validation. C'est la mémoire de l'entreprise : tous les textes anonymisés de Paris et de Lyon, interrogeables en langage naturel, avec les sources.

**Ce qu'il contient** (texte anonymisé uniquement, lignes de test exclues) : appels, rapports et comptes rendus, transcriptions terrain (dictées, contexte des vidéos), interventions (symptôme, panne constatée), décisions du bureau (`validations`). Paris + Lyon, Lyon ne se saute pas.

**Ce qu'il fait**
- `POST /api/ask` `{ question, role, site?, interventionId?, equipementId?, clientId? }` → `{ known, answer, lang, sources[] }`.
  - `sources[]` : `{ id, type, title, date, site, snippet, interventionId?, equipementId?, mediaUrl?, href? }`. `type` ∈ `intervention | report | call | field_media | decision | figure`. `figure` = un chiffre lu dans une vue du cockpit (`href` = l'écran, `title` = le nom de la vue).
  - Répond dans la langue de la question (français par défaut). Chaque affirmation s'appuie sur une source renvoyée. **Sans source suffisante : `known: false` et « Je ne sais pas »**, jamais une réponse inventée.
  - Selon le rôle : bureau Paris → Paris ; bureau Lyon → Lyon ; CEO → les deux sites + les chiffres du cockpit. Un bureau ne reçoit pas les chiffres de marge.
- `GET /api/ask/context?interventionId=…` (et `contextFor(interventionId)` dans `@kaoly/ml/server`) → `{ lastIntervention, summary, sources[] }` : ce qu'on sait de la machine avant d'y aller (« dernière intervention sur cette machine : … »). Lecture SQL directe d'abord (même équipement, puis même client), recherche vectorielle en complément.
- Une vidéo filmée et son rapport sont cherchables **tout de suite** : ce qui n'est pas encore indexé l'est au moment de la question.

**Comment** : index pgvector dans Supabase (table `brain_chunks`, `vector(1536)`, index HNSW, fonction `match_brain_chunks`). Embeddings `openai/text-embedding-3-small` et réponse `alibaba/qwen4-35b-a3b`, par la passerelle Vercel AI Gateway (`AI_GATEWAY_API_KEY`, `BRAIN_EMBEDDING_MODEL`, `BRAIN_LLM_MODEL` : déjà dans Vercel et dans `.env.local`, jamais dans le repo).

**Où on le voit** : barre « Ask the Brain » en haut de `/labo` (l'écran s'appelle « Brain » dans l'interface ; le réseau animé est retiré à la demande d'Amil, 15h22 ; restent le bouton de ré-entraînement, son état réel et le résultat), dans `/bureau` et dans `/ceo`, avec des sources cliquables. Kelvin a un outil `ask_memory`. La page caméra de l'app terrain affiche la dernière intervention sur la machine.

**Deux questions doivent marcher en démo**
1. « Dernière intervention sur ce groupe froid ? » : la vidéo qu'on vient de filmer sort en source.
2. « Pourquoi la marge de Lyon est plus basse ? » : réponse appuyée sur les vues du cockpit et les chiffres de `docs/CLAIMS.md`, sources `figure`.

Honnêteté : la couverture de l'index (N textes indexés sur M) est affichée ; rien n'est codé en dur ; une question hors périmètre reçoit « Je ne sais pas ».

## 4. Stack

| Couche | Choix |
|---|---|
| Backend | Supabase (Postgres, Auth, RLS, Realtime, Storage pour les vidéos, Edge Functions), région Paris |
| Web | Next.js 16 + HeroUI v3, déployé sur Vercel |
| Mobile terrain | Expo SDK 57 + Expo Router + HeroUI Native, `expo-camera` (vidéo), `expo-av` / micro (vocal) |
| Voix | LiveKit Agents (Node ou Python) + LiveKit Cloud, numéro via LiveKit Phone Numbers ou trunk SIP |
| WhatsApp | Vonage Messages API (Sandbox) |
| Cartes | **Mapbox** (Mapbox GL JS via `react-map-gl` sur le web, `@rnmapbox/maps` si besoin sur mobile), géocodage des adresses Paris + Lyon avec l'API Geocoding de Mapbox. Token public `NEXT_PUBLIC_MAPBOX_TOKEN`, restreint aux domaines Vercel |
| ML | TensorFlow.js (entraînement d'un petit réseau dans le navigateur, visualisation en direct) + LLM pour l'extraction et l'anonymisation |

### Contraintes vérifiées à 13h25 (à connaître avant de lancer)

- **LiveKit Phone Numbers = numéros US uniquement, appels entrants uniquement.** Pour un numéro français, il faut un trunk SIP (Vonage, Telnyx…) et un numéro FR demande souvent des justificatifs. **Plan :** numéro US LiveKit tout de suite (achat en 1 clic) + **bouton « appeler l'agent depuis le navigateur »** (LiveKit web SDK) sur la landing et en QR code dans le deck. C'est ce bouton que le jury utilisera : pas d'appel international, pas d'attente.
- **Vonage WhatsApp Sandbox** : gratuit, immédiat, mais **chaque numéro doit d'abord être ajouté à la liste autorisée**, limite **1 message / seconde** et **~100 messages / mois**. → WhatsApp = pour la vidéo et pour 2-3 jurés maximum, pas pour toute la salle.
- **App native** : le jury ne peut pas l'installer depuis une URL. → La montrer dans la vidéo et en direct sur notre téléphone, + QR Expo Go pour ceux qui veulent, + export web de l'app sur `/terrain` en secours.
- **Lunettes Meta** : Meta a un SDK (Device Access Toolkit, en preview développeur) qui donne aux apps iOS/Android l'accès à la caméra des lunettes. On ne l'intègre pas aujourd'hui (module natif, pas de lunettes sur place). **On le présente comme la prochaine étape**, notre app étant déjà construite autour du flux vidéo.

---

## 5. Les agents de build : 1 orchestrateur + 5 workers

> **Mise à jour 13h45 — prioritaire sur cette section :** la répartition et l'ordre définitifs sont dans `ORCHESTRATOR.md`, `CLAUDE.md` et `.claude/agents/`. L'orchestrateur crée un thread T3 par agent (`delegate_task`, Opus, worktree sur `agent/<nom>`) et fusionne lui-même dans `main`. Résumé : d'abord `ui-designer` (références → composants → maquettes → galerie `/design` validée par Amil), `backend` et `ml-data` en parallèle ; `voice-agent` après la porte BACKEND ; puis `web-builder` (bureau, CEO, labo, landing) et `mobile-builder` (une seule page caméra) après validation des maquettes ; `verifier` au gel. Les §5.0 à §5.5 restent la description fonctionnelle de chaque brique.

### 5.0 Agent 0 — Orchestrateur (Fable, sur T3 Code, workers Opus)

**Ce qu'il règle :** éviter que 5 agents partent dans tous les sens, se marchent dessus sur le backend et cassent le déploiement.

**Qui décide quoi :**
- **Amil** décide du produit (parcours, ce qu'on montre, ce qu'on coupe).
- **L'orchestrateur** décide de l'ordre, de l'intégration et de qui touche quoi. Il lance les 5 workers (Opus) avec les briefs du §13, et les relance ou les met en pause.
- **Les workers** ne font que leur périmètre.

**Ses règles :**
1. **Seul l'Agent 1 Backend modifie `supabase/` et `packages/shared/`.** Tout autre besoin passe par `docs/REQUESTS.md`. L'orchestrateur regroupe les demandes, les valide, les donne au Backend par lots, puis annonce aux autres : « schéma v2 en ligne, types régénérés, pull ».
2. **Seul l'orchestrateur touche la racine** : `package.json`, config du monorepo, `vercel.json`, variables d'environnement, README.
3. **Toutes les 20 min, contrôle d'intégration** : `npm run build` et tests passent, déploiement Vercel vert, test de fumée du parcours phare. Un commit qui casse `main` est annulé (`git revert`) et renvoyé à son agent.
4. Il tient `docs/STATUS.md` (vue d'ensemble en haut) et prévient Amil **uniquement** pour une décision produit ou un blocage de plus de 10 min.
5. Il fait respecter la règle d'or : rien de « roadmap » présenté comme fait.

**L'ordre (avec des portes à franchir) :**

| Phase | Heure | Qui | Porte de sortie |
|---|---|---|---|
| 0. Fondations | 13h30 – 13h45 | Orchestrateur : monorepo, projets Vercel + Supabase, fichiers `docs/`, variables d'env. Agent 1 : inventaire des données | Repo en ligne, Vercel déploie une page vide, inventaire écrit |
| 1. Schéma | 13h45 – 14h05 | Agent 1 : schéma v1 + import + types. Les autres : squelettes d'écrans avec le thème v0, **sans appeler la base** | **Porte A** : schéma v1 en base, données Paris + Lyon importées, types publiés dans `packages/shared` |
| 2. Construction | 14h05 – 15h00 | Les 5 workers en parallèle | **Porte B (14h30)** : parcours minimal de bout en bout (appel → intervention → Console). **Porte C (15h00)** : gel |
| 3. Vérif | 15h00 – 15h15 | Agent Vérif + corrections | `REVIEW.md` traité |
| 4. Finition | 15h15 – 16h45 | Landing (Agent 2), corrections, `AGENTS.md` | Plus aucun changement après 16h45 sauf bug bloquant |

**Si la porte B n'est pas franchie à 14h45**, l'orchestrateur met en pause tout ce qui n'est pas sur le parcours phare et concentre les agents dessus.

Règles communes aux workers :
- Monorepo npm workspaces. Chacun **ne modifie que ses dossiers**. Les types partagés vivent dans `packages/shared` (propriétaire : Backend). Demandes de changement → `docs/REQUESTS.md`.
- `git add <ses chemins>` uniquement. Commits petits et fréquents sur sa branche `agent/<nom>` ; l'orchestrateur fusionne dans `main`. Jamais de force-push.
- **Déployé dès la première heure.** Vérifier sur l'URL Vercel, pas en local.
- Thème : tokens dans `packages/shared/theme.ts`. **v0 du cofounder à 13h45**, finale à 15h15. Jamais de couleur en dur.
- Chacun tient sa section de `docs/STATUS.md` : fait / en cours / bloqué / pas encore.

### Structure

```
apps/
  web/                  # Next.js (Vercel)
    app/bureau/         # Agent 2
    app/ceo/            # Agent 2
    app/labo/           # Agent 5 (Labo IA, réseau de neurones)
    app/call/           # Agent 4 (bouton appel navigateur LiveKit)
    app/(landing)/      # Agent 2 à partir de 15h15
  terrain/              # Agent 3 — app Expo
services/
  voice-agent/          # Agent 4 — LiveKit Agents
  whatsapp/             # Agent 4 — webhooks Vonage
packages/
  shared/               # Agent 1 — types, client Supabase, thème
  ml/                   # Agent 5 — anonymisation, dataset, modèles, évals
supabase/
  migrations/  seed/  functions/   # Agent 1
docs/
  PRODUCT.md AGENTS.md DATA_INVENTORY.md CLAIMS.md STATUS.md REQUESTS.md EVALS.md
```

---

### 5.1 Agent 1 — Backend Supabase (lancer en PREMIER)

**Ce qu'il règle :** deux formats Paris / Lyon → une base unique dont tout dépend.

**Comment :**
1. **13h20 – 13h40** : `docs/DATA_INVENTORY.md` : chaque fichier, colonnes, écarts Paris vs Lyon, volumes, doublons. Les **10 chiffres les plus parlants** pour le CEO. **Et dire si les données contiennent des couples « symptôme → vraie panne »** (indispensable pour le Labo IA).
2. Schéma : `sites`, `clients`, `equipements`, `techniciens`, `interventions`, `appels`, `messages`, `medias` (vidéos), `rapports`, `factures`, `validations` (chaque décision humaine : objet, décision, temps passé, qui), `agent_actions`, `dataset_items`, `model_runs`, `users` + `roles`. RLS par rôle.
3. Import `supabase/seed/` : normalise Paris + Lyon, garde `source_site` et `source_id`.
4. Storage `medias` (vidéos terrain) avec règles d'accès.
5. Vues SQL du cockpit (marge par site / tech / type de panne, utilisation, délais, heures d'admin).
6. Fonctions pour les agents : `find_client`, `create_intervention`, `propose_slot`, `assign_tech`, `write_report`, `log_validation`.
7. `docs/CLAIMS.md` : chaque chiffre du pitch + sa requête + son résultat.

**Tests :** Vitest sur les normaliseurs (cas Paris, cas Lyon, cas tordus) ; **réconciliation** (lignes et totaux € identiques avant/après import, par site) ; RLS (un tech ne lit pas les interventions d'un autre).

**Fini quand :** les fronts lisent les vraies données Paris + Lyon et les 6 fonctions répondent.

**MCP :** Supabase, Context7.

---

### 5.2 Agent 2 — Dashboard web (`/bureau`, `/ceo`, puis landing)

**Ce qu'il règle :** le bureau saisit et téléphone toute la journée, en double entre Paris et Lyon ; le CEO ne voit pas où il perd de l'argent.

**Console Bureau (`/bureau`) :**
- File d'interventions Paris + Lyon, **en direct** (Realtime) : panne prédite + confiance, bouton valider / modifier / refuser. **Chaque clic écrit dans `validations`** (c'est la donnée d'entraînement du modèle de validation).
- Planning techniciens (lignes = techs, colonnes = créneaux, glisser-déposer).
- Pour chaque intervention : transcription de l'appel / du WhatsApp, vidéo terrain, rapport.
- Badge « le modèle aurait fait pareil » sur les validations (mode ombre) + taux d'accord du jour.

**Cockpit CEO (`/ceo`) :**
- CA, marge, résultat, Paris vs Lyon côte à côte. En haut : « ce mois-ci, les agents ont libéré X heures = Y interventions en plus ».
- Où part l'argent : marge par type de panne, par technicien, par client ; les 5 pertes en rouge, cliquables jusqu'à la donnée.
- Journal des agents. Admin : utilisateurs, rôles.

**Landing (`/`, à partir de 15h15, avec la DA)** : la phrase de la thèse, les 3 outils (Terrain / Bureau / CEO) + le Labo IA, chiffres de `CLAIMS.md`, **bouton « Appeler l'agent »** (navigateur), bouton « Nous parler sur WhatsApp », QR codes, lien démo.

**UX / UI de référence :** Console → ServiceTitan Dispatch Board, Linear (liste dense, raccourcis), Front (conversations). Cockpit → Stripe Dashboard, Mercury. Chiffres en gros, une couleur d'alerte, pas de camembert.

**Tests :** Playwright sur l'URL déployée : une intervention créée par l'API apparaît sans recharger ; une validation écrit bien une ligne `validations` ; les totaux du cockpit = `CLAIMS.md`.

**MCP :** Supabase, Vercel, Playwright, Context7.

---

### 5.3 Agent 3 — App native Terrain (`apps/terrain`, Expo)

**Ce qu'il règle :** papier, appels au bureau, rapports en retard (donc factures en retard), et aucune trace de ce que le technicien a vraiment trouvé.

**Une seule page : la caméra de collecte.**
1. L'intervention du jour sélectionnée en haut.
2. Filmer l'équipement. L'app **joint automatiquement** le contexte : intervention, client, historique de la machine, transcription de l'appel, panne prédite, heure, position. Upload dans Storage `medias`.
3. Dicter la vraie panne → rapport → le couple « symptôme → vraie panne » part dans `dataset_items`.

**Lunettes Meta / caméra EPI : rien dans l'app.** Une carte « Connecter mes Meta Glass » dans le style du produit est faite par le designer **pour le deck uniquement**.

**UX / UI de référence :** Uber Driver (gros boutons, une action), Jobber / ServiceTitan mobile (fiche job), WhatsApp (geste vocal), app Caméra iOS (enregistrer sans réfléchir).

**Livraison :** Expo Go (QR) pour la démo sur notre téléphone + export web sur `/terrain` en secours.

**Tests :** une vidéo de démo enregistrée à l'avance s'uploade et apparaît dans la Console ; le contexte joint contient bien l'intervention et l'appel ; une vraie panne saisie crée un `dataset_items`.

**MCP :** Supabase, Context7 (docs Expo), EAS CLI.

---

### 5.4 Agent 4 — Voix + WhatsApp (`services/voice-agent`, `services/whatsapp`, `apps/web/app/call`)

**Ce qu'il règle :** les appels qui saturent le bureau, les deux villes qui répondent différemment.

**Le numéro : on part du numéro Vonage qu'Amil a déjà.** Deux options, l'agent choisit dans les 15 premières minutes et l'écrit dans STATUS :

| Option | Comment | Pour | Contre |
|---|---|---|---|
| **A. Vonage → SIP → LiveKit (recommandée)** | Le numéro Vonage renvoie l'appel en SIP vers un trunk entrant LiveKit ; une règle de dispatch envoie l'appel à l'agent | Un seul agent pour le téléphone **et** le bouton navigateur ; LiveKit gère la détection de tour de parole et la latence | Configurer le trunk SIP des deux côtés |
| B. Vonage seul (WebSocket) | La Voice API de Vonage connecte l'appel à un WebSocket audio sur notre serveur | Pas de room LiveKit | Il faut coder soi-même la chaîne voix (STT, LLM, TTS, tours de parole), et le bouton navigateur demande un deuxième chemin |

Le bouton « Appeler l'agent » dans le navigateur reste indispensable (c'est ce que le jury utilisera), donc **l'option A est la bonne sauf blocage SIP**. Si le numéro Vonage est français, ça règle aussi le problème du numéro FR.

**Comment :**
1. **D'abord** un agent LiveKit qui répond sans outils, joignable depuis le **bouton navigateur** sur `/call`. Puis le numéro Vonage branché en SIP. Ensuite seulement les outils.
2. Outils branchés aux fonctions du Backend : trouver le client, prédire la panne (appel au modèle de l'agent 5), proposer un créneau, créer l'intervention.
3. Prompt : français, ton pro, ne promet jamais de prix, confirme adresse + créneau, écrit tout dans `agent_actions` et `appels` (transcription).
4. WhatsApp via Vonage Sandbox, même logique en texte.

**Tests (`docs/EVALS.md`, section Voix) :**
- **20 scénarios** tirés des vrais clients du cas (10 Paris, 10 Lyon, dont 3 pièges : client inconnu, hors périmètre, demande de prix). Score « X/20 » → dans le deck.
- 10 appels navigateur simultanés. Latence de réponse < 1,5 s.

**Fini quand :** n'importe qui clique « Appeler l'agent » et l'intervention apparaît dans la Console en moins de 5 s.

**MCP :** Supabase, Context7 (docs LiveKit et Vonage). CLI `lk` pour LiveKit.

---

### 5.5 Agent 5 — Data & ML (`packages/ml`, `apps/web/app/labo`, `apps/web/app/api/predict`)

**Ce qu'il règle :** rien de ce que la boîte vit n'est capitalisé. Il construit la boucle de données et la rend visible.

**Comment les données circulent jusqu'au dashboard :**

```
appels / vidéos+vraie panne / validations   (écrits par les agents 2, 3, 4 dans Supabase)
        │
        ▼
packages/ml : anonymize() → buildDataset() → dataset_items (Supabase)
        │
        ▼
/labo (navigateur) : charge dataset_items → train() avec TensorFlow.js
        │   └─ à chaque époque, émet un TrainingEvent → l'animation du réseau se met à jour
        ▼
fin d'entraînement : poids → Supabase Storage (models/), métriques → model_runs
        │
        ▼
/api/predict (route Vercel) : charge le dernier modèle → l'agent vocal et la Console l'appellent
```

**Le contrat entre le moteur et l'UI** (dans `packages/ml/types.ts`, publié dès 14h05 pour que l'UI puisse avancer avec de faux événements) :

```ts
type TrainingEvent = {
  epoch: number
  loss: number
  accuracy: number
  layers: { size: number; activations: number[] }[]  // activations sur un exemple témoin
  weights: number[][][]                                 // [couche][neurone entrée][neurone sortie]
}
train(dataset, { epochs, onEvent: (e: TrainingEvent) => void }): Promise<ModelRun>
predict(input): { label: string; confidence: number }
```

**L'UX/UI du réseau de neurones** (sur `/labo`, avec la DA du cofounder) :
- fond sombre, neurones en cercles lumineux, intensité = activation réelle ;
- connexions dont l'épaisseur = |poids| et la couleur = le signe du poids ;
- des impulsions qui traversent le réseau à chaque époque ;
- à côté : courbe de précision qui monte, compteur d'époques, « exemples collectés aujourd'hui » ;
- rendu en Canvas 2D (ou react-three-fiber si le temps le permet), 60 images/s ;
- référence technique : TensorFlow Playground (même principe, données réelles) ; référence visuelle : les vidéos virales de réseaux de neurones (néon, particules).

**Qui fait quoi :** l'Agent 5 fait le moteur **et** la page `/labo`. Si à 14h45 le moteur n'est pas prêt, l'orchestrateur confie l'animation à un worker dédié qui part du contrat `TrainingEvent` avec des faux événements, et l'Agent 5 reste sur le moteur.

**Étapes :**
1. **Anonymisation** : chaque transcription, message, rapport passe par `anonymize()` (noms, téléphones, adresses, emails remplacés par des jetons). Testé.
2. **Dataset diagnostic** : `dataset_items` = (symptôme anonymisé, type d'équipement, âge, historique, saison) → vraie panne. Alimenté par l'historique du cas **si les données le permettent** + chaque nouvelle intervention.
3. **Modèle de diagnostic** : petit réseau de neurones (TensorFlow.js) sur des variables structurées. Déterministe à l'inférence (mêmes entrées → même sortie), entraîné dans le navigateur, sauvegardé dans `model_runs` avec sa précision sur un jeu de test fixe.
4. **Modèle de validation** : à partir de `validations`, prédit valider / refuser avec une confiance. **Mode ombre** : il ne décide rien, on mesure son taux d'accord avec le bureau. Seuil au-delà duquel il pourrait valider seul.
5. **Labo IA (`/labo`)** :
   - le **réseau de neurones animé** (neurones et connexions qui s'allument pendant l'entraînement, épaisseur = poids réels), façon vidéos virales, **mais alimenté par le vrai entraînement** ;
   - courbe de précision par version du modèle ;
   - compteur « exemples collectés aujourd'hui » (appels, vidéos, validations) ;
   - bouton « Ré-entraîner » ;
   - jauge « part du travail du bureau automatisable » par type de tâche, calculée sur le mode ombre ;
   - bloc « Prochaine étape : agence automatisée » (vision, présentée comme telle).

**Honnêteté :** si l'historique du cas ne contient pas de vraies pannes, le dataset de départ est **construit à partir des données du cas et étiqueté « jeu de démo »** dans l'UI et dans le pitch. Le jury vérifie.

**Tests (`docs/EVALS.md`, section ML) :** anonymisation sur 20 textes pièges (0 fuite) ; précision du modèle sur un jeu de test fixe, avant / après ré-entraînement ; même entrée → même prédiction.

**Livrable en plus :** premier jet de `docs/AGENTS.md` (§7).

**MCP :** Supabase, Vercel, Playwright, Context7.

---

## 6. MCP à brancher dans Claude Code (vérifier AVANT de lancer)

`claude mcp list` doit montrer :

| MCP | Commande si absent | Agents |
|---|---|---|
| Supabase | `claude mcp add --transport http supabase https://mcp.supabase.com/mcp` | tous |
| Vercel | `claude mcp add --transport http vercel https://mcp.vercel.com` | 2, 5 |
| Playwright | `claude mcp add playwright -- npx @playwright/mcp@latest` | 2, 5 |
| Context7 (docs Expo, LiveKit, Vonage, TF.js à jour) | `claude mcp add --transport http context7 https://mcp.context7.com/mcp` | tous |
| GitHub | `gh auth status` | tous |

CLI à installer : `lk` (LiveKit), `eas-cli` (Expo), compte Vonage avec la Sandbox Messages activée.

État côté claude.ai à 13h15 (ce n'est pas la config de Claude Code, pour info) : **Supabase = connexion incomplète, Vercel = déconnecté, Stripe = à reconnecter.** Canva, Higgsfield, Arcads = OK pour la DA et la vidéo. Miro = OK pour les schémas. Google Drive = OK pour le lien démo.

---

## 7. `AGENTS.md` (livrable) — 3 schémas, sans prompt

**A. Comment on a construit**

```mermaid
flowchart LR
  A[Amil — décisions produit] --> O[Orchestrateur Fable — ordre, intégration, REQUESTS]
  O --> B1[Backend Supabase — seul à toucher le schéma]
  O --> B2[Dashboard web]
  O --> B3[App Terrain Expo]
  O --> B4[Voix + WhatsApp]
  O --> B5[Data & ML]
  B2 & B3 & B4 & B5 -- demandes de schéma --> O
  B1 -- schéma + types publiés --> B2 & B3 & B4 & B5
  C[Cofounder — naming, DA, thème] --> B2 & B3 & B5
  V[Agent Vérif — barème, claims, pitch] --> O
```

**B. Comment le produit tourne**

```mermaid
flowchart LR
  Client((Client)) -- appel / navigateur / WhatsApp --> VA[Agent vocal LiveKit]
  VA -- prédire panne --> DIAG[Modèle diagnostic]
  VA -- créer intervention --> DB[(Supabase Paris + Lyon)]
  DB -- realtime --> BUR[Console Bureau]
  BUR -- validation --> VAL[Modèle validation, mode ombre]
  DB --> TER[App Terrain : vidéo + contexte + vraie panne]
  TER --> DB
  DB --> CEO[Cockpit CEO]
```

**C. La boucle de données**

```mermaid
flowchart LR
  AP[Appels] --> AN[Anonymisation]
  VI[Vidéos + vraie panne] --> AN
  VB[Validations du bureau] --> AN
  AN --> DS[(Dataset)]
  DS --> TR[Ré-entraînement]
  TR --> DIAG[Modèle diagnostic]
  TR --> VAL[Modèle validation]
  DIAG & VAL --> AUTO[Part du travail automatisée ↑]
  AUTO --> FUT[Agences automatisées à l'étranger]
```

Plus 5 lignes par agent runtime : rôle, données lues, actions possibles, garde-fous, score d'évaluation.

---

## 8. Réel / Pas encore (dans `STATUS.md`)

| Fonctionnalité | Réel (vu marcher sur l'URL / le téléphone) | Pas encore |
|---|---|---|
| Import Paris + Lyon | | |
| Console Bureau temps réel | | |
| Cockpit CEO | | |
| App Terrain : vidéo + contexte | | |
| Agent vocal (téléphone + navigateur) | | |
| WhatsApp | | |
| Anonymisation | | |
| Modèle diagnostic + ré-entraînement | | |
| Modèle validation (mode ombre) | | |
| Lunettes Meta / EPI | — | **Roadmap, deck uniquement** |
| Agences automatisées | — | **Vision** |

**Ce qui est dans « Pas encore » ne se montre pas comme fait.**

---

## 9. Vérifs (15h00 – 15h15) — Agent Vérif (6e session, lecture seule)

Produit `docs/REVIEW.md` :
1. **Barème** : pour chaque critère, la preuve existe-t-elle ? Lien vers l'écran ou le fichier.
2. **Claims** : chaque chiffre de `CLAIMS.md` relancé contre la base ; chaque chiffre de l'UI = celui de `CLAIMS.md`.
3. **Livrables** : repo public, URL qui répond, `AGENTS.md` sans prompt, README.
4. **Parcours phare** de bout en bout, avec un vrai appel navigateur.
5. **Honnêteté** : rien de « roadmap » présenté comme fait dans l'UI ou le pitch.
6. **Pitch** relu contre la checklist §10.
7. Corrections priorisées avec temps estimé.

---

## 10. Pitch (3 min) — checklist psychologie

| Méthode | Application |
|---|---|
| **Accroche en 10 s** | Leur problème chiffré, tiré des données (« Lyon vous coûte X € par mois à ne pas être intégré ») |
| **Aversion à la perte** | Le coût de ne rien faire, par mois |
| **Le CEO est le héros** | On parle de sa boîte, de ses employés qu'il ne peut ni remplacer ni compléter |
| **Preuve en direct** | Un juré clique « Appeler l'agent » pendant le pitch → la ligne apparaît dans la Console |
| **Effet « waouh » visuel** | Le réseau de neurones qui s'entraîne sur l'intervention qu'on vient de créer |
| **Ancrage du prix** | D'abord le coût de l'alternative (2 embauches interdites de toute façon, ERP + intégrateur), puis notre prix |
| **Effet de contraste (3 offres)** | La formule du milieu est celle qu'on vend |
| **Spécificité** | Chiffres précis et vérifiables, score « X/20 » |
| **Règle pic-fin** | Le moment fort (appel live + entraînement) juste avant la fin ; on finit sur l'offre et la vision |
| **Désamorcer les objections** | RGPD (anonymisation + droits + journal), « et si l'IA se trompe » (validation humaine, mode ombre), surveillance des salariés (données anonymisées, information du CSE), coût |

**Structure :**
- 0:00 – 0:20 Le problème chiffré
- 0:20 – 0:35 La thèse en une phrase
- 0:35 – 1:50 Démo : appel live → Console → Terrain (vidéo) → Labo IA (ré-entraînement) → Cockpit
- 1:50 – 2:30 L'offre (3 formules, ancrage, ROI)
- 2:30 – 3:00 La boucle de données → les agences automatisées (vision) + phrase de fin

Réponses prêtes en 10 s / 30 s / 1 min : RGPD et anonymisation, et si le modèle se trompe, surveillance des employés, coût de fonctionnement, délai de déploiement chez eux.

---

## 11. Business model & offre (dernière heure)

- **Mise en place** (forfait) : import Paris + Lyon, paramétrage, formation.
- **Abonnement mensuel** par site ou par technicien, justifié par le ROI de `CLAIMS.md`.
- **Variable** : prix par appel traité, ou part des heures libérées.
- **Option Données** : le dataset et les modèles entraînés restent la propriété du client (argument fort), on facture l'entraînement.
- Trois formules : Essentiel / **Pilote 90 jours** / Complet + modèles.
- Contrat d'une page : périmètre, durée, prix, engagement de résultat mesurable, clause de sortie, clause données (anonymisation, propriété).
- **Chaque montant se justifie par un chiffre du cas.**

---

## 12. Planning

Deadline **17h30**. Soumission **17h15**.

> **Mise à jour 13h40 :** avec la phase design en premier, le gel passe à **15h30** et la vidéo à **15h45 – 16h30** (voir `ORCHESTRATOR.md`). Pitch + business model : 16h15 – 17h15 en parallèle de la fin de la vidéo. Le cofounder doit livrer palette + typo v0 **avant 13h55** et ses captures de références dans `design/references/` : le designer démarre dessus.

### Amil

| Heure | Quoi |
|---|---|
| 13h25 – 13h40 | `claude mcp list` (§6), demander les poids du barème, lancer Agent 1 Backend. Créer les comptes LiveKit + Vonage Sandbox, acheter le numéro US |
| 13h40 – 13h50 | Lire `DATA_INVENTORY.md`, figer le parcours phare, lancer les agents 2, 3, 4, 5 |
| 13h50 – 15h00 | Coordination : tour de `STATUS.md` toutes les 20 min, trancher, vérifier l'URL déployée et l'app sur le téléphone à chaque tour |
| 15h00 – 15h15 | **Gel des fonctionnalités.** Lancer l'Agent Vérif. Faire appeler l'agent par un orga |
| 15h15 – 16h15 | **Tournage de la vidéo démo.** Les agents corrigent ce que la vérif a remonté |
| 16h15 – 17h15 | Pitch + business model + offre avec le cofounder, 2 répétitions chronométrées |
| 17h15 | Soumettre les 5 livrables |

### Cofounder

| Heure | Quoi |
|---|---|
| 13h25 – 13h45 | Naming (3 options, on tranche à 13h45) + **palette v0 et typo** dans `packages/shared/theme.ts` |
| 13h45 – 15h15 | Logo, DA, charte (couleurs, typo, ton, icônes), templates deck, **design du réseau de neurones** du Labo IA à passer à l'agent 5. Thème final à 15h15 |
| 15h15 – 16h15 | Landing avec l'agent 2, habillage de la vidéo (intro, titres, outro avec QR « Appeler l'agent ») |
| 16h15 – 17h15 | Business model, contrat d'une page, design du deck, répétitions |
| 17h15 | Upload Drive (vidéo + deck PDF), vérifier que les liens sont publics |

---

## 13. Briefs

### Brief de l'orchestrateur (à coller dans T3 Code, modèle Fable)

```
Tu es l'orchestrateur du projet [NOM] pour le hackathon Kaoly. Lis docs/PRODUCT.md en entier, surtout §5.0.
Amil décide du produit. Toi, tu décides de l'ordre, de l'intégration et de qui touche quoi.
Lance 5 workers (Opus) avec les briefs du §13, dans l'ordre des phases du §5.0. Agent 1 Backend en premier.
Seul l'Agent 1 modifie supabase/ et packages/shared/. Toi seul modifies la racine du repo.
Traite docs/REQUESTS.md par lots, fais appliquer par l'Agent 1, puis annonce la nouvelle version du schéma.
Toutes les 20 min : build + tests + déploiement Vercel + test de fumée du parcours phare. Annule tout commit qui casse main.
Tiens le haut de docs/STATUS.md à jour. Ne me sollicite que pour une décision produit ou un blocage de plus de 10 min.
Portes : A à 14h05 (schéma + import + types), B à 14h30 (parcours minimal de bout en bout), C à 15h00 (gel).
Si B n'est pas franchie à 14h45, mets en pause tout ce qui n'est pas sur le parcours phare.
```

### Préfixe commun des workers :

```
Tu es l'agent <NOM> du projet. Lis docs/PRODUCT.md en entier.
Tu ne modifies que : <DOSSIERS>. Pour tout autre changement, écris dans docs/REQUESTS.md.
Commits petits et fréquents, uniquement tes chemins, sur ta branche agent/<nom>, jamais de force-push.
Vérifie chaque étape sur l'URL déployée (ou sur le téléphone pour l'app Terrain).
Mets à jour ta section de docs/STATUS.md à chaque étape.
Ne présente jamais comme fait ce que tu n'as pas vu marcher. La roadmap reste étiquetée roadmap.
```

- **Agent 1 Backend** — `supabase/`, `packages/shared/`, `docs/DATA_INVENTORY.md`, `docs/CLAIMS.md`. Mission §5.1. Inventaire rendu avant 13h40, avec la réponse : y a-t-il des couples symptôme → vraie panne dans les données ?
- **Agent 2 Dashboard web** — `apps/web/app/bureau/`, `apps/web/app/ceo/`, puis `apps/web/app/(landing)/` à 15h15. Mission §5.2. En attendant les vues SQL, données factices **au même format**, signalées dans STATUS.
- **Agent 3 App Terrain** — `apps/terrain/`. Mission §5.3. Commence par Ma journée + caméra qui uploade dans Supabase.
- **Agent 4 Voix + WhatsApp** — `services/voice-agent/`, `services/whatsapp/`, `apps/web/app/call/`, section Voix de `docs/EVALS.md`. Mission §5.4. Choisis l'option A ou B pour le numéro Vonage dans les 15 premières minutes. Le bouton navigateur d'abord, puis le numéro, puis les outils un par un.
- **Agent 5 Data & ML** — `packages/ml/`, `apps/web/app/labo/`, `apps/web/app/api/predict/`, section ML de `docs/EVALS.md`, `docs/AGENTS.md`. Mission §5.5. Publie le contrat `TrainingEvent` avant 14h05. Anonymisation et dataset, puis moteur d'entraînement, puis `/api/predict`, puis l'animation branchée sur le vrai entraînement.
- **Agent Vérif (15h00)** — lecture seule sauf `docs/REVIEW.md`. Mission §9.

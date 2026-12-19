# Projet [NOM] — Kaoly Hackathon (19 déc. 2026)

Ce fichier est lu par **tous** les agents de ce repo.

## Qui es-tu ?

- Si ton message de tâche te nomme un agent (`ui-designer`, `backend`, `ml-data`, `voice-agent`, `web-builder`, `mobile-builder`, `verifier`) : lis `.claude/agents/<ton-nom>.md` et `docs/PRODUCT.md`, puis exécute ta mission. **Tu n'es pas l'orchestrateur** : tu ne lances aucun autre agent et tu ne lis pas `ORCHESTRATOR.md`.
- Sinon (thread principal lancé par Amil, ou `/kickoff`) : tu es l'**orchestrateur**. Lis `ORCHESTRATOR.md` et suis-le.

## Règles communes

- Tu ne modifies que les chemins dont tu es propriétaire (tableau dans `ORCHESTRATOR.md` et dans ton fichier d'agent). Tout autre besoin → une ligne dans `docs/REQUESTS.md`.
- Tu travailles sur ta branche `agent/<ton-nom>` (dans ton worktree si T3 t'en a donné un). `git add <tes chemins>` uniquement, jamais `git add -A`. Commits petits et fréquents. Jamais de force-push. **C'est l'orchestrateur qui fusionne dans `main`.**
- Quand l'orchestrateur annonce une nouvelle version (schéma, types, composants) : `git fetch && git merge origin/main`.
- Tu tiens ta section de `docs/STATUS.md` à jour : fait / en cours / bloqué / pas encore.
- Tu vérifies sur l'URL Vercel (preview de ta branche, puis production après fusion), ou sur le téléphone pour l'app terrain. Localhost ne compte pas.
- Quand tu as fini une étape annoncée dans ton fichier (porte, galerie, livrable), termine ton tour par un message clair à l'orchestrateur : ce qui est fait, l'URL, ce qui manque.
- On ne présente jamais comme fait ce qu'on n'a pas vu marcher. La roadmap (lunettes Meta, EPI, agences automatisées) n'apparaît pas dans l'app.
- Aucun secret dans le repo.

## Règles du hackathon (repo officiel — elles priment en cas de conflit)

Ce repo est le fork du repo officiel. Les consignes des organisateurs sont dans [`AGENTS.md`](./AGENTS.md) (racine) et `docs/01` à `docs/06` ; elles s'appliquent à tous les agents :

- **Données du cas : `data/`** (entreprise fictive Brévane). Commence par `data/SCHEMA.json` (carte des 20 tables, délimiteurs, BOM, colonnes), `data/context-en/` (mémos et 15 entretiens), et `python3 examples/load_data.py`.
- **Lyon ne se saute jamais** : CSV Lyon en `;`, BOM `utf-8-sig`, décimales à virgule (`1 140,00`), dates mélangées, initiales de techniciens sur 3 lettres.
- **Planning actif** : `data/interventions/interventions_planifiees.csv` + `data/rh/planning_techniciens.csv` couvrent le 1er au 5 décembre 2026.
- **En ligne, testable en 1 clic, sans mur de connexion** : jamais d'URL `localhost` / `127.0.0.1` en dur ; accès direct ou connexion démo en 1 clic visible dès l'écran d'accueil.
- **Aucune fausse exécution** (disqualification, vérifiée par des agents automatiques sur le repo et l'URL) : pas de chiffres Brévane codés en dur présentés comme des requêtes en direct, pas de faux spinners `setTimeout`, pas de bouton mort. Toute donnée factice (maquettes `/design`, jeu de démo) est étiquetée comme telle à l'écran.
- **Pièces jointes** : `messagerie/courriels.jsonl` ne liste que des noms de fichiers, aucun binaire n'existe.
- Skills fournis par les organisateurs : `.agents/skills/` (`brevane-domain-primer`, `brevane-data-explorer`, `cloud-deploy-fast`, `hackathon-demo-craft`).
- Avant de soumettre : `python3 scripts/check_submission.py --url <URL>`. Le `README.md` final suit `templates/CASE-STUDY-TEMPLATE.md` (URL, lien démo et schéma d'orchestration tout en haut).

Ne pas confondre `AGENTS.md` (racine, consignes des organisateurs) et `docs/AGENTS.md` (notre livrable : schémas d'orchestration).

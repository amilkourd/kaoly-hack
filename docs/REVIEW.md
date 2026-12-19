# REVIEW — vérification avant soumission (16h32 → 16h45, 19 déc.)

Agent `verifier`, lecture seule. Production : https://kaoly-hack.vercel.app · repo : https://github.com/amilkourd/kaoly-hack · branche `main` @ `3c5a786`.
Esthétique non jugée (refonte en cours jusqu'à 16h52).

## À corriger avant 17h15

**Bloquant** : aucun trouvé. Pas de chiffre Brévane en dur dans `apps/web/app` / `apps/web/lib` hors `/design`, pas de faux minuteur, pas de `localhost` dans le code servi, aucun secret suivi, `check_submission.py` passe.

**Important**
1. `README.md` l.8 : le champ « Builders (2) » ne nomme qu'Amil. Correction : ajouter le nom et le GitHub du coéquipier, ou passer à « Builders (1) ».
2. `README.md` l.10 : le lien de démo est l'URL du site, pas une vidéo. Correction : mettre le lien de la vidéo (Loom/YouTube) dès qu'elle existe, sinon le laisser tel quel en sachant que c'est un point ouvert.
3. `README.md` l.34 (§2.3, app terrain) : présenté comme fait (« Video, dictated note and the confirmed fault are stored with the job. A draft invoice is prepared… »). Or `docs/STATUS.md` dit que rien n'a été testé sur un vrai iPhone et qu'aucun envoi n'a eu lieu sur une intervention réelle (testé seulement sur simulateur, avec un job de test). Correction : ajouter « (tested on simulator and on the web export at /terrain; not yet on a real phone) », ou le rejouer sur `/terrain` avant 17h15.
4. `README.md` l.45-46 (§3, étapes 2 et 3) : « Kelvin speaks English or French », l'appel au micro, l'appel téléphonique et le clic « Approve » sur une demande créée par Kelvin n'ont pas été vus marcher (STATUS : « Appel au micro et appel téléphonique : à tester par Amil », « Clic de validation … non rejoué »). Correction : un appel réel depuis `/call` puis une validation dans `/bureau` avant 17h15. À défaut, ajouter « (voice path tested by replaying a call in text) ».

**Mineur**
5. `README.md` l.35 : « 43,519 anonymised job texts … are indexed (of 54,085) » est périmé : la production renvoie `"coverage":{"indexed":54085,"total":54085}` (`POST /api/ask`). Correction : « All 54,085 anonymised job texts from Paris and Lyon are indexed ».
6. `README.md` l.36 : « retrained from the Brain screen, in the browser » : le code est réel (`apps/web/app/labo/LaboClient.tsx` l.180-195, import dynamique de `@kaoly/ml/train`, `@tensorflow/tfjs` dans `apps/web/package.json`, et le run en service a `"source":"labo-navigateur"`), mais STATUS dit « Ré-entraînement depuis l'écran non rejoué depuis la refonte ». Correction : cliquer une fois sur Retrain sur `/labo` en production après 16h52.
7. `README.md` l.70 : « the Cockpit shows administrative hours actually saved (0 so far, honestly) » : la vue `v_admin_hours` est bien lue (`apps/web/app/ceo/CeoCockpit.tsx` l.67, `apps/web/lib/frost/cockpit.ts` l.86), mais je n'ai pas vu la valeur 0 à l'écran. Correction : à vérifier à l'œil sur `/ceo` après la refonte, ou retirer « (0 so far, honestly) ».
8. `README.md` l.13 : « pick a screen in the left rail » : le HTML de `/` ne contient en dur que des liens vers `/call`, `/ceo` et `/labo`. Pas de lien direct vers `/bureau` (Console) ni `/map` trouvé dans le HTML de l'accueil, peut-être via le rail côté client. Correction : vérifier à l'œil que Console et Map sont joignables en un clic depuis l'accueil.

## Vérifié et conforme (exécuté)

- **`python3 scripts/check_submission.py --url https://kaoly-hack.vercel.app`** : les 3 contrôles passent (HTTP 200, diagramme dans le README, zéro `localhost`).
- **Pages en production** (curl) : `/`, `/bureau`, `/ceo`, `/labo`, `/map`, `/call`, `/terrain`, `/design` répondent 200 ; `/api/predict/dataset` et `/api/predict/runs` répondent 200 ; `/api/ask/context` répond 400 sans paramètre (attendu). Aucun mur de connexion.
- **Littéraux 48, 29, 83.4, 682, 54085, 23.9** : aucune occurrence dans `apps/web/app` ni `apps/web/lib` hors `/design` (seul `icon.svg` contient `48`, c'est un viewBox). Dans `/design`, seulement des coordonnées GPS et des données factices de `_fixtures/fake-data.ts`. D'où viennent les chiffres en production :
  - 83.4 % : `GET /api/predict/runs` → `accuracy 0.83405`, `n_test 1163`, `source "labo-navigateur"`, `datasetDemo false` (lu dans `model_runs`).
  - 48 / 29 % : `POST /api/ask` (marge de Lyon) → source `figure:v_marge_site` avec `taux_marge_directe` 48.2 % / 28.6 % (lu dans la vue).
  - 54 085 : `coverage.total` renvoyé par `/api/ask`.
- **`setTimeout`** : 3 occurrences, aucune ne simule un chargement : `apps/web/app/bureau/_lib/useBureau.ts` l.91 (retire après 10 s le surlignage d'une carte arrivée en temps réel), `apps/terrain/src/app/index.tsx` l.196 et `apps/terrain/src/lib/brain.ts` l.12 (délais d'abandon de 8 s sur des requêtes réseau).
- **`localhost`** : uniquement dans le code de bibliothèques du bundle Expo (`apps/web/public/terrain/_expo/...` : supabase-js, expo-linking) et dans `apps/terrain/export-web.sh`, qui remplace justement les URL locales. Aucun appel vers localhost.
- **Secrets** : aucun fichier `.env*` suivi par git. Un seul JWT dans le dépôt : `apps/web/public/terrain/_expo/static/js/web/__common-*.js`, de rôle `anon` (clé publique Supabase, protégée par RLS). Normal. Aucune clé `sk-`, `ghp_`, `AKIA`, `xox` trouvée. WhatsApp lit ses secrets dans `process.env` (`apps/web/app/call/whatsapp/_lib/vonage.ts`).
- **`/api/predict`** (exemple du README) : `FROID-01` à 0.911, `modelRunId` présent, `"source":"supabase"`.
- **`/api/ask`** : « Quel est le cours du bitcoin ? » → `"known":false,"answer":"Je ne sais pas."`, aucune source. « Pourquoi la marge de Lyon est plus basse ? » → réponse sourcée (`v_marge_site`, etc.), chiffres identiques à CLAIMS §3/§4/§5/§1.
- **Données factices étiquetées** : `/design` affiche « Mockup — sample data » (vu dans le HTML servi), et le titre est « design gallery (mockups, sample data) ».
- **Roadmap absente** : aucune occurrence de lunettes, Meta, EPI ou « agences automatisées » dans `apps/web`, `apps/terrain/src` et `packages/ui`. Le README ne promet pas WhatsApp (seulement des commentaires de code et la route `/call/whatsapp/inbound`, qui existe).
- **README** conforme au gabarit : nom, URL, lien de démo, schéma en tête ; schéma Mermaid en tête de §5 ; sections 1 à 6 présentes.
- **3 chiffres de CLAIMS rejoués sur `data/`** (Python, Lyon en `;` + `utf-8-sig`) :
  - §9 : 12 942 bons Lyon → **12 942** ✔
  - §2 : DDE 1 457, LMA 1 417, total 2 874 → **1 457 / 1 417 / 2 874** ✔
  - §8 : 93 113 appels, 13 795 non décrochés, 17 527 `suivi_intervention` → **93 113 / 13 795 / 17 527** ✔

## Barème (35 / 30 / 25 / 10)

- **Impact métier (35)** : solide et chiffré (CLAIMS rejouables). On perd des points si le jury ne voit pas la boucle appel → Console → terrain marcher en vrai : faire l'appel et la validation (points 3 et 4) en 10 min.
- **Exécution technique (30)** : vraie API, vrai modèle, Brain sourcé avec « Je ne sais pas ». Le risque est un écran cassé par la refonte de 16h52 : rejouer les 6 pages après le dernier déploiement.
- **Expérience / démo (25)** : pas de vidéo de démo (point 2). Les affirmations non vues (terrain sur téléphone, voix) font perdre de la crédibilité si le jury teste ; les corrections du README des points 3 à 5 prennent 5 min.
- **Schéma d'orchestration (10)** : présent, détaillé, conforme. Rien à faire.

## Non vérifié (pas exécuté)

- Parcours au navigateur (pas d'appel navigateur faute de temps) : micro sur `/call`, numéro +1 201 875 1724, clic Approve dans `/bureau`, Retrain dans `/labo`, envoi vidéo depuis `/terrain`.
- Rendu de chaque écran après la refonte (les pages répondent 200, contenu côté client non inspecté).
- Boutons sans action : recherche statique seulement (aucun `href="#"` ni `onClick={() => {}}`) ; pas de clic sur chaque bouton.
- Images générées dans l'app terrain : non inspectées (pas de mot « sample/fictive » trouvé dans `apps/terrain/src` ; l'app lit la journée de démo en base, à étiqueter « demo day » à l'écran si ce n'est pas déjà fait).
- Valeur « 0 » des heures administratives économisées à l'écran (point 7).
- `services/laya/bench/RESULTS.md` et les 9 autres chiffres de CLAIMS.

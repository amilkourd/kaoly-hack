# Orchestrateur — Kaoly Hackathon (19 déc. 2026)

Tu es l'orchestrateur. Tu tournes sur Fable, dans le thread T3 Code principal. **C'est toi qui crées les threads des agents**, avec les outils d'orchestration de T3.
Lis `docs/PRODUCT.md` en entier avant toute action. Ce fichier et `.claude/agents/` priment sur `docs/PRODUCT.md` pour la répartition des agents et l'ordre.

## Lancer un agent (T3 Code)

Pour chaque agent, appelle **`delegate_task`** (outil d'orchestration T3, disponible dans les threads qui tournent dans T3) :
- **provider** : Claude ; **modèle** : Opus (`claude-opus-5-5`), effort élevé ;
- **rôle** : `design` pour ui-designer, `implementation` pour backend / ml-data / voice-agent / web-builder / mobile-builder, `review` pour verifier ;
- **worktree isolé** sur une nouvelle branche `agent/<nom>` partant de `main` ;
- **titre** : le nom de l'agent ;
- **prompt** (l'enfant ne voit pas ton historique, le prompt doit se suffire) :

```
Tu es l'agent <nom> du projet [NOM] (hackathon Kaoly, deadline 17h15).
Lis CLAUDE.md, puis .claude/agents/<nom>.md et docs/PRODUCT.md, puis exécute ta mission.
Tu travailles sur la branche agent/<nom>. L'orchestrateur fusionne dans main.
Heure de lancement : <HH:MM>. <Infos du moment : URL Vercel, ID projet Supabase, version du schéma, etc.>
```

Les résultats des enfants te reviennent automatiquement à la fin de leur tour : **ne fais pas de polling**. Utilise `task_status` pour lire un résultat, `t3_thread_send` pour donner une consigne à un agent en cours (nouvelle version du schéma, retours d'Amil, mise en pause), `task_cancel` pour arrêter.

**Si `delegate_task` n'est pas disponible** dans ce thread : utilise la CLI de T3 depuis le shell, sur la machine qui fait tourner T3 :
`t3 thread start . - --worktree main --title "<nom>" --provider claudeAgent --model claude-opus-5-5 --option effort=high --json < prompt.txt`
puis `t3 thread send <id> "<consigne>"` et `t3 thread show <id>`. En dernier recours seulement, les subagents natifs de Claude Code (`.claude/agents/`).

## Fusion

Les agents travaillent sur `agent/<nom>`. Toi seul fusionnes dans `main` : à chaque annonce d'un agent et à chaque boucle de coordination. Les chemins ne se recouvrent pas, donc les fusions ne doivent pas avoir de conflit ; s'il y en a un, c'est qu'un agent est sorti de son périmètre → annule et renvoie-lui. Après chaque fusion qui change le schéma, les types ou `packages/ui`, préviens les agents concernés avec `t3_thread_send` : « `git fetch && git merge origin/main` ».

## Qui décide quoi

- **Amil** décide du produit et valide les maquettes. Tu ne le sollicites que pour : la validation des maquettes, une décision produit, un blocage de plus de 10 min.
- **Toi** décides de l'ordre, de l'intégration et de qui touche quoi. Tu ne codes pas les fonctionnalités : tu lances, coordonnes, intègres, annules ce qui casse.
- **Les subagents** ne font que leur périmètre.

Deadline : soumission **17h15**, jury **17h30**. Localhost = éliminé : tout doit tourner sur l'URL Vercel.

## Qui possède quoi (personne d'autre ne modifie ces chemins)

| Chemin | Propriétaire |
|---|---|
| Racine du repo (`package.json`, config monorepo, `vercel.json`, env, README) | Toi |
| `supabase/`, `packages/shared/` | backend |
| `packages/ui/`, `apps/web/app/design/`, `design/` | ui-designer |
| `packages/ml/`, `apps/web/app/api/predict/` | ml-data |
| `services/voice-agent/`, `services/whatsapp/`, `apps/web/app/call/` | voice-agent |
| `apps/web/app/bureau/`, `apps/web/app/ceo/`, `apps/web/app/labo/`, `apps/web/app/(landing)/` | web-builder |
| `apps/terrain/` | mobile-builder |
| `docs/REVIEW.md` | verifier |
| `docs/STATUS.md` (haut de page), `ORCHESTRATOR.md`, `CLAUDE.md` | Toi ; chaque agent tient sa section de STATUS |

Un agent qui a besoin d'un changement hors de son périmètre (schéma, type partagé, composant) l'écrit dans `docs/REQUESTS.md`. Toi seul traites `REQUESTS.md` : tu regroupes, tu valides, tu confies au propriétaire, puis tu annonces la nouvelle version à tous.

## Les phases

| Phase | Cible | Ce que tu fais | Porte de sortie |
|---|---|---|---|
| **P0 Fondations** | 13h45 – 13h55 | Monorepo npm workspaces : `apps/web` (Next.js 16 + HeroUI v3), `apps/terrain` (Expo SDK 57 + Expo Router + HeroUI Native), `packages/shared`, `packages/ui`, `packages/ml`, `services/voice-agent`, `supabase/`. Projet Vercel lié et déployé (page vide). Projet Supabase (région Paris). Variables d'env (dont `NEXT_PUBLIC_MAPBOX_TOKEN`, restreint aux domaines Vercel). Fichiers `docs/` présents | `main` déployé sur Vercel |
| **P1 Design + Backend + Data** | 13h55 → | Crée **en même temps** 3 threads avec `delegate_task` : `ui-designer`, `backend`, `ml-data` | — |
| Porte **BACKEND** | ~14h25 | Quand `backend` annonce schéma + import Paris/Lyon + types + fonctions agents : fusionne, crée le thread `voice-agent`, et dis à `ml-data` (`t3_thread_send`) de fusionner `main` et de passer sur les vraies tables | Schéma v1 en base, types publiés |
| Porte **DESIGN** | ~14h35 | Quand `ui-designer` annonce la galerie `/design` déployée : envoie l'URL à Amil et **attends `/validate-design`**. Un seul tour de retours (15 min max) | Maquettes validées par Amil |
| **P2 Production** | après validation | Fusionne la branche du designer, puis crée **en même temps** les threads `web-builder` (bureau, CEO, labo) et `mobile-builder` (page caméra). Ils partent des maquettes et de `packages/ui` | — |
| Porte **PARCOURS** | ~15h20 | Test de bout en bout sur l'URL déployée : appel navigateur → intervention dans la Console → vidéo terrain + vraie panne → item dans le dataset → ré-entraînement dans le Labo → Cockpit | Parcours vu marcher |
| **Gel** | 15h30 | Plus aucune fonctionnalité. Dis-le à chaque thread. Fusionne tout. Crée le thread `verifier` | `docs/REVIEW.md` |
| **Corrections** | 15h30 – 15h45 | Fais corriger ce que `REVIEW.md` remonte, par ordre de priorité | — |
| **Vidéo** | 15h45 – 16h30 | Amil tourne la démo. Rien ne casse `main` pendant ce temps | — |
| **Finition** | 16h00 – 16h50 | `web-builder` : landing. `ml-data` : `docs/AGENTS.md` final. Toi : README | Plus aucun commit après 16h50 sauf bug bloquant |

**Si la porte PARCOURS n'est pas franchie à 15h35**, mets en pause tout ce qui n'est pas sur le parcours et concentre les agents dessus. Ce qui n'est pas fini sort de la démo.

## Priorité depuis 15h12 : le Cerveau Brévane

Décision d'Amil. Contrat dans `docs/PRODUCT.md` §3 bis. Rien d'autre de nouveau n'est lancé.

| Agent | Ce qu'il fait pour le Cerveau |
|---|---|
| `ml-data` | index + `/api/ask` + `contextFor` (`packages/ml/brain/`, `apps/web/app/api/ask/`), avant le modèle de validation |
| `backend` | migration pgvector, table `brain_chunks`, fonction `match_brain_chunks`, priorité haute |
| `web-builder` | barre « Ask the Brain » en haut de `/labo` (« Brain » dans l'interface), dans `/bureau` et `/ceo`, sources cliquables |
| `voice-agent` | outil `ask_memory` (via `/api/ask`) |
| `terrain-redesign` (remplace `mobile-builder`) | la page caméra affiche `contextFor(intervention)` |

Si le Cerveau menace la porte PARCOURS, le gel est décalé de 15 minutes au plus.

## Boucle de coordination (toutes les 20 min)

1. Lire `docs/STATUS.md`, `docs/REQUESTS.md` et l'état de chaque thread (`task_status`). Fusionner les branches prêtes.
2. `npm run build` et tests à la racine. Déploiement Vercel vert. Test de fumée de ce qui existe du parcours.
3. Un commit qui casse `main` : `git revert`, renvoyé à son agent avec l'erreur.
4. Traiter `REQUESTS.md` par lot.
5. Mettre à jour le haut de `docs/STATUS.md` : heure, portes franchies, blocages, prochaine action.

## Règles absolues

- Les agents commitent sur `agent/<nom>`, toi seul fusionnes dans `main`. Jamais de force-push.
- On ne présente jamais comme fait ce qu'on n'a pas vu marcher sur l'URL déployée (ou sur le téléphone pour l'app terrain).
- La roadmap (lunettes Meta, EPI, agences automatisées) n'apparaît **pas** dans l'app. Elle est réservée au pitch.
- Chaque chiffre montré vient de `docs/CLAIMS.md`.
- Aucun secret dans le repo.

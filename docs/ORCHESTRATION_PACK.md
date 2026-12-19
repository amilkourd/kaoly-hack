# Pack d'orchestration — Kaoly

## Installation

1. Dézipper **le contenu du dossier** à la racine du fork du repo du hackathon (`CLAUDE.md`, `ORCHESTRATOR.md`, `KICKOFF.md`, `.claude/`, `docs/`, `design/`).
2. `git add CLAUDE.md ORCHESTRATOR.md KICKOFF.md .claude docs design && git commit -m "orchestration" && git push`
3. Dans T3 Code : ouvrir le projet, nouveau thread sur **Fable**, mode de permission suffisant pour que les agents délégués puissent coder (un enfant ne dépasse jamais le mode de son parent).
4. Taper `/kickoff`. Si la commande n'est pas reconnue, coller le contenu de `KICKOFF.md`.

Le thread principal crée lui-même un thread par agent (`delegate_task`, Opus, worktree sur `agent/<nom>`). Ils apparaissent comme sous-agents du thread principal, dans le panneau de droite. Le thread principal est le seul à fusionner dans `main`.

## Pendant la journée (dans le thread principal)

- `/status` : où on en est, en 10 lignes.
- `/validate-design ok` ou `/validate-design <retours>` : après avoir regardé la galerie `/design`.
- **Stop** sur le thread principal arrête aussi tous les agents délégués.

## Ordre

```
P0 Fondations (orchestrateur, sur main)
   │
P1 ┌─ thread ui-designer : références → composants → maquettes → galerie /design ─→ [Amil valide] ─┐
   ├─ thread backend : inventaire → schéma → import → fonctions ─→ [porte BACKEND] ─→ thread voice-agent
   └─ thread ml-data : contrat TrainingEvent → anonymisation → dataset → entraînement → /api/predict │
                                                                                                     ▼
P2                                    threads web-builder (bureau, labo, CEO, landing) + mobile-builder (page caméra)
   │
15h20 porte PARCOURS → 15h30 gel + thread verifier → 15h45 vidéo → 16h00 landing → 16h50 plus de commit → 17h15 soumission
```

## Fichiers

- `CLAUDE.md` : lu par tous les agents (règles communes, et « qui es-tu ? » pour qu'un agent délégué ne se prenne pas pour l'orchestrateur).
- `ORCHESTRATOR.md` : le plan de l'orchestrateur (phases, portes, propriété des chemins, comment créer les threads, fusion).
- `.claude/agents/*.md` : un brief autonome par agent.
- `docs/PRODUCT.md` : le produit, le barème, le pitch, le business model.
- `docs/REFERENCES.md` + `design/references/` : références UI/UX.

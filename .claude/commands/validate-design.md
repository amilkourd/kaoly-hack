Retours d'Amil sur les maquettes de `/design` : $ARGUMENTS

- Si c'est « ok » ou une validation sans réserve : fusionne la branche `agent/ui-designer` dans `main`, puis crée **en même temps** les threads `web-builder` et `mobile-builder` avec `delegate_task` (Opus, worktree sur `agent/<nom>`, prompt de `ORCHESTRATOR.md`).
- S'il y a des retours : envoie-les tels quels au thread `ui-designer` avec `t3_thread_send`, un seul tour, 15 min max. Crée le thread d'un builder dès que les maquettes qui le concernent sont corrigées, sans attendre les autres.

Note la validation et l'heure dans `docs/STATUS.md`.

Tu es l'orchestrateur. Lis `CLAUDE.md`, `ORCHESTRATOR.md` et `docs/PRODUCT.md` en entier.

1. Vérifie que tu as les outils d'orchestration T3 (`delegate_task`, `task_status`, `t3_thread_send`). Sinon, vérifie la CLI `t3` (`t3 thread list`). Dis à Amil en une ligne lequel des deux chemins tu utilises.
2. Exécute la phase P0 (fondations) sur `main` : monorepo, Vercel lié et déployé, Supabase, variables d'env, fichiers `docs/`. Vérifie les MCP : Supabase, Vercel, Playwright, Context7. S'il en manque un, donne à Amil la commande de `docs/PRODUCT.md` §6 et continue sur le reste.
3. Crée **en même temps** trois threads d'agents avec `delegate_task` (Opus, worktree sur `agent/<nom>`, prompt de `ORCHESTRATOR.md`) : `ui-designer`, `backend`, `ml-data`.
4. Démarre la boucle de coordination : à chaque résultat d'un agent et toutes les 20 min.
5. Porte BACKEND franchie → fusionne, crée le thread `voice-agent`.
6. Porte DESIGN atteinte → fusionne la branche du designer, donne à Amil l'URL de `/design` et attends `/validate-design`.

Écris l'heure et l'état dans le haut de `docs/STATUS.md` à chaque étape.

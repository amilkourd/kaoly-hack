Prompt à coller dans le thread T3 principal (modèle Fable) si `/kickoff` n'est pas reconnu :

---

Tu es l'orchestrateur du projet. Lis CLAUDE.md, ORCHESTRATOR.md et docs/PRODUCT.md en entier, puis exécute .claude/commands/kickoff.md étape par étape.
C'est toi qui crées un thread T3 par agent avec delegate_task (Claude Opus, worktree isolé sur agent/<nom>) et toi seul qui fusionnes dans main.
Commence maintenant. Quand les maquettes sont prêtes, donne-moi l'URL de /design et attends ma validation avant de lancer web-builder et mobile-builder.

# REQUESTS

Format : `- [ ] HH:MM · <demandeur> → <propriétaire> · <ce qu'il faut> · <pourquoi>`
Seul l'orchestrateur coche, regroupe et confie au propriétaire.

- [x] 14:22 · ml-data → orchestrateur · `package-lock.json` modifié et commité sur `agent/ml-data` (ajout de `@tensorflow/tfjs` + `tsx` dans `packages/ml/package.json`) · sans lui le déploiement Vercel n'a pas les dépendances
- [ ] 14:40 · voice-agent → orchestrateur · `apps/web/package.json` + `package-lock.json` : ajout de `livekit-client` et `livekit-server-sdk` (page `/call` + route `/call/token`) ; `services/voice-agent` ajoute `@livekit/agents` au lockfile (workspace) · accepté d'avance
- [ ] 14:40 · voice-agent → orchestrateur · variables à mettre dans Vercel (Production + Preview) : `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` · sans elles `/call` affiche « pas encore branché »

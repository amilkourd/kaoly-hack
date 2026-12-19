# REQUESTS

Format : `- [ ] HH:MM · <demandeur> → <propriétaire> · <ce qu'il faut> · <pourquoi>`
Seul l'orchestrateur coche, regroupe et confie au propriétaire.

- [x] 14:22 · ml-data → orchestrateur · `package-lock.json` modifié et commité sur `agent/ml-data` (ajout de `@tensorflow/tfjs` + `tsx` dans `packages/ml/package.json`) · sans lui le déploiement Vercel n'a pas les dépendances
- [x] 14:38 · ml-data → backend · `write_report` copie `interventions.symptome` tel quel dans `dataset_items.entree` : anonymiser à l'écriture (ou ne stocker que le texte anonymisé) · le texte brut reste en base alors que le dataset est censé être anonymisé
- [ ] 14:38 · ml-data → backend · `write_report` copie `interventions.symptome` tel quel dans `dataset_items.entree` : anonymiser à l'écriture (ou ne stocker que le texte anonymisé) · le texte brut reste en base alors que le dataset est censé être anonymisé
- [ ] 14:40 · voice-agent → orchestrateur · `apps/web/package.json` + `package-lock.json` : ajout de `livekit-client` et `livekit-server-sdk` (page `/call` + route `/call/token`) ; `services/voice-agent` ajoute `@livekit/agents` au lockfile (workspace) · accepté d'avance
- [ ] 14:40 · voice-agent → orchestrateur · variables à mettre dans Vercel (Production + Preview) : `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` · sans elles `/call` affiche « pas encore branché »

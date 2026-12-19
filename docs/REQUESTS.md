# REQUESTS

Format : `- [ ] HH:MM · <demandeur> → <propriétaire> · <ce qu'il faut> · <pourquoi>`
Seul l'orchestrateur coche, regroupe et confie au propriétaire.

- [x] 14:22 · ml-data → orchestrateur · `package-lock.json` modifié et commité sur `agent/ml-data` (ajout de `@tensorflow/tfjs` + `tsx` dans `packages/ml/package.json`) · sans lui le déploiement Vercel n'a pas les dépendances
- [x] 14:38 · ml-data → backend · `write_report` copie `interventions.symptome` tel quel dans `dataset_items.entree` : anonymiser à l'écriture (ou ne stocker que le texte anonymisé) · le texte brut reste en base alors que le dataset est censé être anonymisé
- [ ] 14:38 · ml-data → backend · `write_report` copie `interventions.symptome` tel quel dans `dataset_items.entree` : anonymiser à l'écriture (ou ne stocker que le texte anonymisé) · le texte brut reste en base alors que le dataset est censé être anonymisé
- [x] 14:40 · voice-agent → orchestrateur · `apps/web/package.json` + `package-lock.json` : ajout de `livekit-client` et `livekit-server-sdk` (page `/call` + route `/call/token`) ; `services/voice-agent` ajoute `@livekit/agents` au lockfile (workspace) · accepté d'avance
- [x] 14:40 · voice-agent → orchestrateur · variables à mettre dans Vercel (Production + Preview) : `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` · sans elles `/call` affiche « pas encore branché »
- [ ] 15:20 · mobile-builder → backend · les interventions planifiées du 2 déc. (`PLAN-2026-*`) ont `symptome` NULL (et `panne_predite` NULL) : `write_report` n'ajoute donc rien à `dataset_items` pour elles. Proposition : dans `write_report`, prendre `coalesce(v_i.symptome, symptome de intervention_origine, notes_dispatch ?)` · sinon le parcours terrain sur une intervention planifiée du cas ne fait pas monter le compteur du Labo (seules les interventions créées par l'agent vocal, qui ont un symptôme, le font)

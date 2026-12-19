# REQUESTS

Format : `- [ ] HH:MM · <demandeur> → <propriétaire> · <ce qu'il faut> · <pourquoi>`
Seul l'orchestrateur coche, regroupe et confie au propriétaire.

- [x] 14:22 · ml-data → orchestrateur · `package-lock.json` modifié et commité sur `agent/ml-data` (ajout de `@tensorflow/tfjs` + `tsx` dans `packages/ml/package.json`) · sans lui le déploiement Vercel n'a pas les dépendances
- [ ] 14:38 · ml-data → backend · `write_report` copie `interventions.symptome` tel quel dans `dataset_items.entree` : anonymiser à l'écriture (ou ne stocker que le texte anonymisé) · le texte brut reste en base alors que le dataset est censé être anonymisé

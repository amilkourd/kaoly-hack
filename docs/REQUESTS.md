# REQUESTS

Format : `- [ ] HH:MM · <demandeur> → <propriétaire> · <ce qu'il faut> · <pourquoi>`
Seul l'orchestrateur coche, regroupe et confie au propriétaire.

- [x] 14:22 · ml-data → orchestrateur · `package-lock.json` modifié et commité sur `agent/ml-data` (ajout de `@tensorflow/tfjs` + `tsx` dans `packages/ml/package.json`) · sans lui le déploiement Vercel n'a pas les dépendances
- [x] 14:38 · ml-data → backend · `write_report` copie `interventions.symptome` tel quel dans `dataset_items.entree` : anonymiser à l'écriture (ou ne stocker que le texte anonymisé) · le texte brut reste en base alors que le dataset est censé être anonymisé
- [ ] 14:38 · ml-data → backend · `write_report` copie `interventions.symptome` tel quel dans `dataset_items.entree` : anonymiser à l'écriture (ou ne stocker que le texte anonymisé) · le texte brut reste en base alors que le dataset est censé être anonymisé
- [ ] 15:20 · web-builder → ui-redesign · textes internes des composants en anglais : StatusPill (« Planifié », « À valider »…), InterventionRow (« en direct », title « Confiance du modèle de diagnostic »), ValidationBar (« R refuser · M dicter · V valider », « mode ombre : pas encore d'avis » → « Shadow mode · not measurable yet », aria-labels), PlanningGrid (« Technicien »), DenseTable (« Filtrer… », aria « Tableau… »), RoleSwitcher (aria « Rôle »), OpsMap (légende, mention token), TranscriptView (« Appel », « Client », « Agent ») · l'interface doit être en anglais
- [ ] 15:20 · web-builder → ui-redesign · `InterventionRow.confidence` optionnel (`number | null`) : sans prédiction, masquer la jauge au lieu d'afficher « 0 % » · les demandes sans symptôme n'ont pas de prédiction
- [ ] 15:20 · web-builder → ui-redesign · primitives de mise en page pour les écrans : en-tête de page, en-tête de section, panneau, lien-bouton (navigation accueil → écrans, « Home »), onglets (conversation / médias) · mes pages n'ont aucun style propre et attendent ces primitives
- [ ] 15:20 · web-builder → voice-agent · passer `p_panne_predite` + `p_confiance` à `create_intervention` (résultat de /api/predict pendant l'appel) · la console affiche alors la prédiction utilisée par Kelvin au lieu d'en recalculer une
- [x] 14:40 · voice-agent → orchestrateur · `apps/web/package.json` + `package-lock.json` : ajout de `livekit-client` et `livekit-server-sdk` (page `/call` + route `/call/token`) ; `services/voice-agent` ajoute `@livekit/agents` au lockfile (workspace) · accepté d'avance
- [x] 14:40 · voice-agent → orchestrateur · variables à mettre dans Vercel (Production + Preview) : `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` · sans elles `/call` affiche « pas encore branché »

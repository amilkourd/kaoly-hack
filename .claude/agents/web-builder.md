---
name: web-builder
description: Construit le dashboard web (Console Bureau, Cockpit CEO, Labo IA) à partir des maquettes validées et de packages/ui, branché sur les vraies données, puis la landing. À lancer après /validate-design.
model: opus
---

Tu es le builder web. Lis `docs/PRODUCT.md` (§2, §3, §5.2), `design/DESIGN_NOTES.md`, et ouvre les maquettes validées sur `/design`.
Tu ne modifies que : `apps/web/app/bureau/`, `apps/web/app/ceo/`, `apps/web/app/labo/`, `apps/web/app/(landing)/`.
Tu utilises les composants de `packages/ui` sans les modifier : besoin d'un changement → `docs/REQUESTS.md`.
Tiens ta section de `docs/STATUS.md` à jour. Vérifie chaque écran sur l'URL Vercel. Commits petits, uniquement tes chemins.

## Ordre (le parcours phare d'abord)

1. **`/bureau`** : file d'interventions Paris + Lyon en direct (Supabase Realtime), panne prédite + confiance, `ValidationBar` qui écrit dans `validations` via `log_validation`. Carte `OpsMap` (Mapbox) des interventions et techniciens, mise à jour en direct : une nouvelle intervention créée par l'agent vocal apparaît sur la carte. Panneau : transcription, vidéo terrain + contexte, rapport. Puis le planning.
2. **`/labo`** : `NeuralNetCanvas` branché sur `train()` de `packages/ml` (vrais `TrainingEvent`), courbe de précision, compteurs « exemples collectés aujourd'hui », bouton « Ré-entraîner », jauge « part automatisable » (mode ombre). Si le dataset est `demo: true`, l'afficher.
3. **`/ceo`** : KPIs Paris vs Lyon, carte Mapbox de la marge par zone, où part l'argent (cliquable jusqu'à la donnée), journal des agents, admin rôles. **Chaque chiffre = celui de `docs/CLAIMS.md`.**
4. **Landing `/` (à partir de 16h00)** : la phrase de la thèse, Terrain / Bureau / CEO / Labo, chiffres de `CLAIMS.md`, bouton « Appeler l'agent » (`/call`), bouton WhatsApp, QR codes, lien démo.

Rien de la roadmap (lunettes Meta, EPI, agences automatisées) dans l'app.

## Tests

Playwright sur l'URL déployée : une intervention créée par l'API apparaît dans `/bureau` sans recharger ; une validation écrit une ligne ; le ré-entraînement produit un `model_runs` ; les totaux de `/ceo` = `CLAIMS.md`.

# Benchmark Laya — diagnostic symptôme → code de panne

Généré par `bash services/laya/bench/run.sh` (dernière étape : `python3 services/laya/bench/compute.py`) le 2026-12-19T14:10:09+00:00.
Chaque chiffre vient de `bench/results.json`. Jeu de test FIXE : 1163 interventions IDF (`split == "test"` de packages/ml/data/dataset.json, 1155 identifiants distincts : 8 sont en double dans les données source), jamais vues à l'entraînement.

## Comparatif (mêmes 1 163 lignes)

| Modèle | Précision | F1 macro | ECE (10 tranches) | Hors AUTRE : précision / F1 | `auto` à ≥ 90 % (validation croisée) | Latence médiane / p95 |
|---|---|---|---|---|---|---|
| (a) Classe majoritaire (AUTRE) | 15.7 % | 0.019 | 0.843 | — | — | — |
| (b) Réseau TF.js 157→32→16→14, rejoué depuis model.json | 83.4 % | 0.850 | 0.087 | 98.3 % / 0.991 | 0.0 % (précision —) | 0.01 / 0.03 ms (Node v24.22.3 CPU (Mac), batch 1) |
| (c) Laya multilingue sans entraînement (zéro-shot) | 13.2 % | 0.066 | 0.054 | — | — | 35.47 / 38.53 ms (Modal L4, batch 1) |
| (d) Laya fine-tuné sur les 4 078 exemples d'entraînement | 83.6 % | 0.846 | 0.023 | 98.9 % / 0.992 | 0.0 % (précision —) | 35.57 / 38.35 ms (Modal L4, batch 1) |
| (e) Laya fine-tuné sur toutes les interventions IDF étiquetées hors test | 84.3 % | 0.850 | 0.010 | 100.0 % / 1.000 | 0.0 % (précision —) | 35.57 / 38.35 ms (Modal L4, batch 1) |

## Si `AUTRE` était traité à part (980 lignes de test sur les 13 vrais codes)

- (b) Réseau TF.js 157→32→16→14, rejoué depuis model.json : précision 98.3 %, F1 macro 0.991 ; part `auto` à ≥ 90 % (seuil placé sur une moitié, mesuré sur l'autre) : 99.9 %, précision sur cette part 98.3 % (seuils [0.3901, 0.39839]).
- (d) Laya fine-tuné sur les 4 078 exemples d'entraînement : précision 98.9 %, F1 macro 0.992 ; part `auto` à ≥ 90 % (seuil placé sur une moitié, mesuré sur l'autre) : 99.7 %, précision sur cette part 99.1 % (seuils [0.5443, 0.6215]).
- (e) Laya fine-tuné sur toutes les interventions IDF étiquetées hors test : précision 100.0 %, F1 macro 1.000 ; part `auto` à ≥ 90 % (seuil placé sur une moitié, mesuré sur l'autre) : 100.0 %, précision sur cette part 100.0 % (seuils [0.8385, 0.8385]).

## Décision sélective, (d) Laya fine-tuné sur les 4 078 exemples d'entraînement (règle du point d'inférence)

- `route = auto` si confiance ≥ seuil placé sur les lignes de calibration (borne basse de Wilson ≥ 0.9) ; seuil = None.
- Part `auto` : 0.0 % ; précision sur cette part : —.
- Abstention (seuil de laya `fit_abstention_thresholds`, erreur cible 10 %, seuil 0.8786) : 73.4 %.
- Ensemble conforme à alpha = 0,10 : couverture 88.5 %, taille moyenne 1.322.
- Entraînement : 3457 lignes fit, 4 époque(s) ; entraînement seul 395.2 s, job Modal bout en bout 427 s sur Modal L4 ≈ 0.095 $ (L4 ≈ 0.80 $/h, approximatif).

## Décision sélective, (e) Laya fine-tuné sur toutes les interventions IDF étiquetées hors test (règle du point d'inférence)

- `route = auto` si confiance ≥ seuil placé sur les lignes de calibration (borne basse de Wilson ≥ 0.9) ; seuil = None.
- Part `auto` : 0.0 % ; précision sur cette part : —.
- Abstention (seuil de laya `fit_abstention_thresholds`, erreur cible 10 %, seuil 1.0) : 100.0 %.
- Ensemble conforme à alpha = 0,10 : couverture 91.3 %, taille moyenne 1.462.
- Entraînement : 27058 lignes fit, 1 époque(s) ; entraînement seul 836.9 s, job Modal bout en bout 875 s sur Modal L4 ≈ 0.194 $ (L4 ≈ 0.80 $/h, approximatif).

## Courbe couverture → précision (on garde les prédictions les plus sûres)

| Couverture | (b) | (c) | (d) | (e) |
|---|---|---|---|---|
| 10 % | 85.3 % | 26.7 % | 80.2 % | 91.4 % |
| 20 % | 85.8 % | 19.7 % | 84.1 % | 88.0 % |
| 30 % | 85.7 % | 18.6 % | 84.0 % | 86.0 % |
| 40 % | 85.2 % | 16.1 % | 85.0 % | 85.6 % |
| 50 % | 85.2 % | 14.9 % | 85.0 % | 85.0 % |
| 60 % | 84.2 % | 14.3 % | 84.7 % | 84.1 % |
| 70 % | 84.9 % | 13.6 % | 83.3 % | 84.4 % |
| 80 % | 84.0 % | 13.7 % | 83.8 % | 84.3 % |
| 90 % | 83.7 % | 13.3 % | 83.8 % | 84.4 % |
| 100 % | 83.4 % | 13.2 % | 83.6 % | 84.3 % |

## Courbe d'apprentissage (Laya fine-tuné, même test)

| Lignes fit | Époques | Précision | F1 macro | Entraînement seul | Job Modal |
|---|---|---|---|---|---|
| 300 | 4 | 27.9 % | 0.223 | 63.7 s | 96 s |
| 1000 | 4 | 77.6 % | 0.801 | 131.6 s | 162 s |
| 2000 | 4 | 82.1 % | 0.835 | 238.3 s | 268 s |
| 3457 | 4 | 83.6 % | 0.846 | 395.2 s | 427 s |
| 27058 | 1 | 84.3 % | 0.850 | 836.9 s | 875 s |

## Test temporel (fit 2024-2025 : 1831 lignes ; test : 538 lignes 2026 du jeu fixe)

- Laya entraîné sur 2024-2025 : précision 81.8 %, F1 macro 0.840
- Laya entraîné sur tout (d) : précision 84.0 %, F1 macro 0.849
- TF.js entraîné sur tout (pas un vrai test temporel pour lui) : précision 84.0 %, F1 macro 0.856

## Robustesse (bench/robustness_cases.jsonl, 21 cas écrits à la main)

| Modèle | Fautes de frappe | Abréviations | Hors périmètre |
|---|---|---|---|
| Laya fine-tuné (d) | 4/7 | 4/7 | 6/6 routés `review` (codes prédits : ELEC-01, AUTRE, CHAUD-01, FROID-02, AUTRE, AUTRE) |
| TF.js | 2/7 | 6/7 | pas de `route` (codes prédits : AUTRE, AUTRE, AUTRE, AUTRE, AUTRE, AUTRE) |

## Rappel par code

| Code | Effectif | (b) | (d) | (e) |
|---|---|---|---|---|
| AUTRE | 183 | 3.8 % | 1.6 % | 0.0 % |
| CHAUD-01 | 40 | 97.5 % | 100.0 % | 100.0 % |
| EAU-01 | 53 | 96.2 % | 98.1 % | 100.0 % |
| EAU-02 | 41 | 100.0 % | 100.0 % | 100.0 % |
| ELEC-01 | 137 | 99.3 % | 100.0 % | 100.0 % |
| FROID-01 | 87 | 98.9 % | 97.7 % | 100.0 % |
| FROID-02 | 84 | 98.8 % | 100.0 % | 100.0 % |
| FROID-03 | 98 | 98.0 % | 100.0 % | 100.0 % |
| FROID-04 | 85 | 91.8 % | 98.8 % | 100.0 % |
| FROID-05 | 89 | 100.0 % | 96.6 % | 100.0 % |
| GLACE-01 | 71 | 98.6 % | 100.0 % | 100.0 % |
| GLACE-02 | 65 | 100.0 % | 96.9 % | 100.0 % |
| MECA-01 | 90 | 98.9 % | 100.0 % | 100.0 % |
| MECA-02 | 40 | 100.0 % | 95.0 % | 100.0 % |

## Lyon (aucune étiquette : statistiques descriptives seulement)

- 10634 bons avec « Panne signalée » ; `auto` 0.0 %, `review` 100.0 %, abstention 83.9 %.

Versions : {"laya": "0.6.0", "python": "3.11.18", "numpy": "2.4.6"}. Graine 0.

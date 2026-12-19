# Benchmark Laya — diagnostic symptôme → code de panne

Généré par `python3 services/laya/bench/compute.py` le 2026-12-19T13:46:25+00:00. Chaque chiffre vient de `bench/results.json`.
Jeu de test FIXE : 1163 interventions IDF (`split == "test"` de packages/ml/data/dataset.json), jamais vues à l'entraînement.

## Comparatif (mêmes 1 163 lignes)

| Modèle | Précision | F1 macro | ECE (10 tranches) | Couverture max à ≥ 90 % (Wilson, a posteriori) | Latence médiane / p95 |
|---|---|---|---|---|---|
| Classe majoritaire (AUTRE) | 15.7 % | 0.019 | 0.843 | 0.0 % | — |
| Réseau TF.js 157→32→16→14 (rejoué depuis model.json) | 83.4 % | 0.850 | 0.087 | 0.0 % | 0.01 / 0.01 ms (Node v24.22.3 CPU (Mac), batch 1) |
| Laya multilingue sans entraînement (zéro-shot, 14 codes en options) | 13.2 % | 0.066 | 0.054 | 0.0 % | 35.64 / 40.00 ms (Modal L4, batch 1) |
| Laya multilingue fine-tuné (3 457 fit + 621 cal = les 4 078 exemples d'entraînement) | 82.7 % | 0.844 | 0.029 | 0.0 % | 34.81 / 37.61 ms (Modal L4, batch 1) |

## Décision sélective de Laya fine-tuné

- Règle `route` : auto si confiance >= seuil de bande placé sur le jeu cal (borne basse Wilson 95 % de la précision >= 0.9) ; seuil = None.
- Part routée `auto` : 0.0 % ; précision sur cette part : —.
- Abstention (seuil de laya `fit_abstention_thresholds`, erreur cible 10 %, seuil 0.9043) : 92.4 %.
- Ensemble conforme à alpha = 0,10 : couverture 88.8 %, taille moyenne 1.374.
- Entraînement : 3457 exemples fit, 4 époques ; job Modal bout en bout 432 s (entraînement seul : None s) sur Modal L4 ≈ 0.096 $ (tarif L4 approx. 0.80 $/h).

## Courbe couverture → précision (on garde les prédictions les plus sûres)

| Couverture | Réseau TF.js 157→32→16→14 | Laya multilingue sans entraînement | Laya multilingue fine-tuné |
|---|---|---|---|
| 10 % | 85.3 % | 26.7 % | 81.0 % |
| 20 % | 85.8 % | 19.7 % | 84.5 % |
| 30 % | 85.7 % | 18.6 % | 83.7 % |
| 40 % | 85.2 % | 16.1 % | 83.7 % |
| 50 % | 85.2 % | 14.9 % | 84.0 % |
| 60 % | 84.2 % | 14.3 % | 83.0 % |
| 70 % | 84.9 % | 13.6 % | 83.5 % |
| 80 % | 84.0 % | 13.7 % | 83.8 % |
| 90 % | 83.7 % | 13.3 % | 83.8 % |
| 100 % | 83.4 % | 13.2 % | 82.7 % |

## Courbe d'apprentissage (Laya fine-tuné, même test)

| Exemples fit | Précision | F1 macro | Job Modal (bout en bout) |
|---|---|---|---|
| 300 | 36.4 % | 0.351 | 120 s |
| 1000 | 77.7 % | 0.807 | 167 s |
| 2000 | 82.0 % | 0.838 | 300 s |

## Test temporel (fit 2024-2025, test = 538 lignes 2026 du jeu fixe)

- laya_trained_2024_2025 : précision 81.6 %, F1 macro 0.833
- laya_trained_all : précision 83.5 %, F1 macro 0.852
- tfjs_trained_all_same_rows : précision 84.0 %, F1 macro 0.856

## Robustesse (bench/robustness_cases.jsonl, 21 cas écrits à la main)

| Modèle | Fautes de frappe | Abréviations | Hors périmètre routés `review` |
|---|---|---|---|
| Laya fine-tuné | 6/7 | 5/7 | 6/6 (codes prédits : ELEC-01, AUTRE, ELEC-01, AUTRE, AUTRE, AUTRE) |
| TF.js | 2/7 | 6/7 | pas de `route` (codes prédits : AUTRE, AUTRE, AUTRE, AUTRE, AUTRE, AUTRE) |

## Précision par code (Laya fine-tuné vs TF.js)

| Code | Effectif | Rappel Laya | Rappel TF.js |
|---|---|---|---|
| AUTRE | 183 | 2.7 % | 3.8 % |
| CHAUD-01 | 40 | 97.5 % | 97.5 % |
| EAU-01 | 53 | 98.1 % | 96.2 % |
| EAU-02 | 41 | 100.0 % | 100.0 % |
| ELEC-01 | 137 | 97.1 % | 99.3 % |
| FROID-01 | 87 | 96.5 % | 98.9 % |
| FROID-02 | 84 | 97.6 % | 98.8 % |
| FROID-03 | 98 | 99.0 % | 98.0 % |
| FROID-04 | 85 | 96.5 % | 91.8 % |
| FROID-05 | 89 | 92.1 % | 100.0 % |
| GLACE-01 | 71 | 100.0 % | 98.6 % |
| GLACE-02 | 65 | 100.0 % | 100.0 % |
| MECA-01 | 90 | 100.0 % | 98.9 % |
| MECA-02 | 40 | 97.5 % | 100.0 % |

## Lyon (aucune étiquette : statistiques descriptives seulement)

- 10634 bons avec « Panne signalée » ; `auto` 0.0 %, `review` 100.0 %, abstention 94.2 %.
- Codes prédits parmi les `auto` : {}

Versions : {"laya": "0.6.0", "python": "3.11.18", "numpy": "2.4.6"}. Graine 0.

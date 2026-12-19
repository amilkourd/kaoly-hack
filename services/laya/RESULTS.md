# Résultats ml-laya (19 déc. 2026)

Tous les chiffres viennent de commandes relançables (voir README). Benchmark détaillé, généré : [`bench/RESULTS.md`](bench/RESULTS.md)
et [`bench/results.json`](bench/results.json) (modèles × mesures, pour le Labo).

## 1. Diagnostic symptôme → code de panne (14 classes), jeu de test fixe de 1 163 interventions IDF

Une commande : `bash services/laya/bench/run.sh` (601 s, ≈ 0,31 $ de L4) ; (e) avec `WITH_29K=1` (job de 875 s, ≈ 0,19 $).
Chiffres ci-dessous = dernier passage, copiés de `bench/results.json`.

| Modèle | Précision | F1 macro | ECE | Hors AUTRE (980 lignes) | Latence médiane |
|---|---|---|---|---|---|
| (a) Classe majoritaire (AUTRE) | 15,7 % | 0,019 | 0,843 | — | — |
| (b) Réseau TF.js 157→32→16→14, **rejoué** depuis `model.json` | 83,4 % | 0,850 | 0,087 | 98,3 % | 0,01 ms (Node, CPU) |
| (c) Laya multilingue zéro-shot | 13,2 % | 0,066 | 0,054 | — | 35,5 ms (L4) |
| (d) Laya fine-tuné, 3 457 fit + 621 cal (les 4 078 exemples) | 83,6 % | 0,846 | 0,023 | 98,9 % | 35,6 ms (L4) |
| (e) Laya fine-tuné, 27 058 fit + 899 cal (toutes les interventions IDF étiquetées hors test, 1 époque) | **84,3 %** | 0,850 | **0,010** | **100,0 %** | idem (d) |

- **(d) contre TF.js : à égalité** (+0,2 point sur ce passage, −0,7 au passage précédent : le fine-tune GPU n'est pas
  bit à bit reproductible, deux passages de la même configuration ont donné 82,7 % et 83,6 %). Laya est mieux calibré et environ 3 000× plus lent.
- **(e) atteint le plafond des données** : 980/980 sur les 13 vrais codes, 0/183 sur `AUTRE` → 84,3 % = 1 − 15,7 %.
  Le jeu complet a été construit avec `buildDataset` de ml-data (`build_full.ts`) ; le script échoue si une ligne du test fixe
  apparaît dans l'entraînement (vérifié : 0 fuite, test identique ligne à ligne). **Pas d'équivalent TF.js entraîné sur les mêmes
  lignes** : demandé à ml-data dans `docs/REQUESTS.md`.
- **`AUTRE` est la seule source d'erreur** : rappel 3,8 % (TF.js), 1,6 % (d), 0 % (e). Ses symptômes ressemblent à ceux des autres codes.
- **`route` à ≥ 90 % de précision** (seuil placé sur une moitié du test, mesuré sur l'autre, borne basse de Wilson) :
  - sur les 1 163 lignes : **0 %** pour TF.js, (d) et (e) ; la règle du point d'inférence (seuil placé sur les lignes de calibration) donne aussi 0 % ;
  - **si `AUTRE` était traité à part** (980 lignes) : TF.js 99,9 % `auto` à 98,3 % de précision, (d) 99,7 % à 99,1 %, (e) 100 % à 100 %.
    C'est un calcul « oracle » (on enlève les lignes dont on sait qu'elles sont `AUTRE`) : il montre que les 13 codes sont appris,
    pas qu'on peut automatiser 99 % du flux réel, où l'on ne sait pas d'avance qu'une demande finira en `AUTRE`.
- **Courbe d'apprentissage** (4 époques, même test) : 300 → 27,9 % ; 1 000 → 77,6 % ; 2 000 → 82,1 % ; 3 457 → 83,6 % ; 27 058 (1 époque) → 84,3 %.
- **Test temporel** (fit 2024-2025, 1 831 lignes ; test = 538 lignes 2026) : 81,8 %, contre 84,0 % pour (d). TF.js n'est pas réentraîné ici ;
  ml-data mesure son modèle 2024-2025 à 80,1 % sur les 1 163 lignes (docs/EVALS.md, non rejoué ici).
- **Robustesse (21 cas écrits à la main)** : fautes de frappe Laya (d) 4/7, TF.js 2/7 ; abréviations Laya 4/7, TF.js 6/7 ;
  hors périmètre, Laya route les 6 en `review` mais prédit un code. Sur 7 cas, le résultat de Laya varie d'un entraînement
  à l'autre (6/7 et 5/7 au passage précédent) : à lire comme une tendance, pas une mesure.
- **Coût** : (d) 395 s d'entraînement (job de 427 s, ≈ 0,10 $) ; (e) 837 s (job de 875 s, ≈ 0,19 $), tarif L4 approximatif 0,80 $/h.

## 2. Lyon (pas de code de panne : statistiques descriptives seulement)

10 634 bons lyonnais avec « Panne signalée » (texte libre, `;`, BOM), modèle (d) : `auto` 0 %, `review` 100 %, abstention 83,9 %.
Aucune étiquette inventée. `unbound` n'existe pas pour ce modèle (voir README).

## 3. Décisions du bureau (interventions IDF, dépannages, découpage fixe par hash)

`uvx modal run modal_app.py::train_office --task prio|piece`, puis `evaluate --run office_prio|office_piece` :

| Décision typée | Test | Classe majoritaire | Laya fine-tuné | ECE | Part `auto` |
|---|---|---|---|---|---|
| Priorité P1/P2/P3 (symptôme, canal, équipement, sous contrat) | 1 500 | 52,5 % (P2) | **65,3 %** | 0,028 | 0 % |
| Pièce à commander ? (oui/non) | 1 500 | 74,6 % (non) | 74,6 % | 0,036 | 0 % |

- La priorité s'apprend (+12,8 points sur la classe majoritaire) mais pas assez pour l'automatiser à 90 %.
- « Pièce à commander » n'est **pas prévisible** depuis le symptôme dans ces données : Laya ne fait pas mieux que « toujours non ».
- Autres décisions que les données permettent d'entraîner (colonnes de `interventions_idf.csv`) : sous contrat (`contrat_id`),
  `devis_a_faire` (416 cas), `client_absent` (1 012). Non entraînées faute de temps.

## Ce qui n'a pas marché / pas fait

- `VegaAgent` (route, abstain, unbound natifs) : lancé sur Modal, arrêté après 20 min sans résultat (implémentation de référence lente).
- Équivalent TF.js entraîné sur les ≈ 28 000 interventions : demandé à ml-data.
- Le point d'inférence sert encore le premier modèle (d) (`runs/classic`, 82,7 %), pas (e).

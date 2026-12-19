# Résultats ml-laya (19 déc. 2026)

Tous les chiffres viennent de commandes relançables (voir README). Benchmark détaillé, généré : [`bench/RESULTS.md`](bench/RESULTS.md)
et [`bench/results.json`](bench/results.json) (modèles × mesures, pour le Labo).

## 1. Diagnostic symptôme → code de panne (14 classes), jeu de test fixe de 1 163 interventions IDF

| Modèle | Précision | F1 macro | ECE (10 tranches) | Latence médiane |
|---|---|---|---|---|
| (a) Classe majoritaire (AUTRE) | 15,7 % | 0,019 | 0,843 | — |
| (b) Réseau TF.js 157→32→16→14, **rejoué** depuis `packages/ml/model/model.json` | **83,4 %** | **0,850** | 0,087 | 0,01 ms (Node, CPU) |
| (c) Laya multilingue zéro-shot (14 codes en options) | 13,2 % | 0,066 | 0,054 | 35,6 ms (L4) |
| (d) Laya multilingue fine-tuné sur Modal (3 457 fit + 621 cal) | 82,7 % | 0,844 | **0,029** | 34,8 ms (L4) |

- **Laya fait un peu moins bien que le petit réseau** (−0,7 point de précision), est mieux calibré (ECE 0,029 contre 0,087),
  3 000 fois plus lent par prédiction, et coûte ≈ 0,10 $ d'entraînement (job Modal L4 de 432 s, tarif L4 ≈ 0,80 $/h, approximatif).
- **Plafond des données** : la classe `AUTRE` (183 lignes, 15,7 % du test) a un rappel de 2,7 % (Laya) et 3,8 % (TF.js) : ses symptômes
  ressemblent à ceux des autres codes. Les 13 autres codes sont reconnus à plus de 95 %. Les deux modèles sont donc au plafond (≈ 84 %).
- **Zéro-shot inutilisable** (13,2 %, sous la classe majoritaire) : le gain vient entièrement des réparations confirmées.
- **Courbe d'apprentissage** (même test) : 300 exemples → 36,4 % ; 1 000 → 77,7 % ; 2 000 → 82,0 % ; 3 457 → 82,7 %.
- **Test temporel** (fit 2024-2025 seulement, 1 831 lignes ; test = 538 lignes 2026 du jeu fixe) : 81,6 %, contre 83,5 % pour Laya
  entraîné sur tout et 84,0 % pour TF.js (entraîné sur tout, donc pas un vrai test temporel pour lui ; non réentraîné ici, faute de tfjs installé). Pour mémoire, ml-data mesure le TF.js entraîné sur 2024-2025 à 80,1 %, sur les 1 163 lignes du test (docs/EVALS.md, chiffre non rejoué ici).
- **Robustesse** (21 cas écrits à la main, `bench/robustness_cases.jsonl`) : fautes de frappe, Laya 6/7 contre TF.js 2/7 ;
  abréviations de technicien, Laya 5/7 contre TF.js 6/7 ; hors périmètre, Laya route les 6 en `review` mais prédit quand même un code
  (ELEC-01 pour « le wifi ne marche plus ») ; TF.js répond AUTRE à 0,32 pour les 6.
- **Décision sélective** : sur le jeu `cal`, aucun seuil de confiance ne garantit 90 % de précision (borne basse de Wilson) :
  **part `auto` = 0 %**, tout part en `review`. Le seuil d'abstention de laya (erreur cible 10 %) est à 0,904 → 92,4 % d'abstention.
  Ensemble conforme (alpha 0,10) : couverture 88,8 %, 1,37 code en moyenne (souvent {code, AUTRE}).
  Cause : 80 % des confiances tombent entre 0,8 et 0,9 ; l'erreur (AUTRE) est répartie sur toutes les confiances.

## 2. Lyon (pas de code de panne : statistiques descriptives seulement)

`uvx modal run modal_app.py::lyon` sur les 10 634 bons lyonnais avec « Panne signalée » (texte libre, `;`, BOM) :
`auto` 0 %, `review` 100 %, abstention 94,2 %. Aucune étiquette inventée. `unbound` n'existe pas pour ce modèle (voir README).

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
- Entraînement sur les ≈ 29 000 interventions IDF étiquetées : non fait.
- Le modèle `full` (même configuration que (d), relancé par `bench/run.sh` pour mesurer la durée d'entraînement seule) tournait encore à la rédaction.

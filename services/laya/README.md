# services/laya — Laya (modèle de décision typée) entraîné sur Modal

Agent `ml-laya`. Modèle : [`convaiinnovations/laya-multilingual`](https://huggingface.co/convaiinnovations/laya-multilingual)
(mmBERT, 322 M, Apache 2.0), paquet `laya==0.6.0`. Données : les vraies interventions du cas.

| Fichier | Rôle |
|---|---|
| `prepare_data.py` | JSONL depuis `packages/ml/data/dataset.json` (même jeu de test fixe que le réseau TF.js) + Lyon |
| `prepare_office.py` | décisions du bureau : priorité P1/P2/P3, pièce à commander (dépannages IDF) |
| `laya_core.py` | fine-tune (`laya.train.finetune`), évaluation, `route` / ensemble conforme |
| `modal_app.py` | app Modal `kaoly-laya` : entraînement GPU L4, évaluation, point d'inférence (T4, scale to zero) |
| `bench/` | benchmark Laya vs TF.js : `run.sh` (une commande), `compute.py`, `results.json`, `RESULTS.md`, `robustness_cases.jsonl` |
| `build_full.ts` | jeu complet : toutes les interventions IDF étiquetées hors test fixe (même featurisation et anonymisation que ml-data) |
| `smoke_local.py` | essai CPU local sur 240 lignes (valide l'API, pas un résultat) |

```bash
python3 services/laya/prepare_data.py && python3 services/laya/prepare_office.py
npx -y tsx services/laya/build_full.ts      # jeu complet (~28 000 lignes), vérifie qu'aucune ligne du test ne fuit
cd services/laya
LAYA_TRAIN_ONLY=1 uvx modal run modal_app.py::train_classic           # diagnostic (≈ 7 min L4)
LAYA_TRAIN_ONLY=1 uvx modal run modal_app.py::train_office --task prio
uvx modal deploy modal_app.py                                         # point d'inférence
bash bench/run.sh                                                     # benchmark complet (une commande)
WITH_29K=1 bash bench/run.sh                                          # + (e) entraînement sur ~28 000 interventions
```

**Un passage complet de `bench/run.sh`** (mesuré le 19 déc. 2026, sans `WITH_29K`) : **601 s** de bout en bout
(`/usr/bin/time`), 9 jobs Modal pour 1 408 s cumulées (5 entraînements en parallèle, puis probabilités, robustesse, Lyon),
soit **≈ 0,31 $** au tarif L4 approximatif de 0,80 $/h (durée création → arrêt de chaque app, donc un majorant).
Il régénère `bench/results.json` et `bench/RESULTS.md`. Le fine-tune n'est pas bit à bit déterministe sur GPU : deux passages
de la même configuration (graine 0) ont donné 82,7 % puis 83,6 % sur le test fixe ; les chiffres publiés sont ceux du dernier passage.

`LAYA_TRAIN_ONLY=1` : n'enregistre pas le point web, pour lancer plusieurs `modal run` en parallèle.
Poids du modèle : volume Modal `kaoly-laya-cache` (`runs/<nom>/`), jamais dans git.

## Point d'inférence

`POST https://snakoffice--kaoly-laya-predictor-predict.us-east.modal.run`

```bash
curl -s -X POST https://snakoffice--kaoly-laya-predictor-predict.us-east.modal.run \
  -H 'content-type: application/json' \
  -d '{"symptom":"plus de glaçons, on a un evenement ce soir","equipmentType":"machine_a_glacons"}'
# {"label":"GLACE-01","confidence":0.8251,"top":[...],"route":"review","abstain":true,
#  "route_target_precision":0.9,"prediction_set":["GLACE-01","AUTRE"],"model":"laya-multilingual fine-tuné (Modal)"}
```

Entrée : `symptom` (requis), `equipmentType`, `equipmentAgeYears`, `priorHistory`, `season`.

**CPU seul, sans GPU** (2 cœurs, 5,5 Gio, `min_containers=0`, `max_containers=1`, arrêt 60 s après la dernière requête).
Mesuré le 19 déc. 2026 : premier appel 18,1 s (démarrage à froid, vu par curl), ensuite 0,73 s (0,6 s de calcul dans
le conteneur, `cpu_probe`), sortie identique à la version T4. Coût au tarif lu sur modal.com/pricing (CPU 0,0000131 $/cœur/s,
mémoire 0,00000222 $/Gio/s) : 0,0000384 $/s de conteneur, soit ≈ 0,003 $ pour un appel isolé (18 s de démarrage + 60 s d'attente
avant arrêt), ≈ 0,00003 $ par appel supplémentaire dans la minute ; **0 $ à l'arrêt**. En T4, la carte seule coûtait 0,000150 $/s.

## Ce que `route`, `abstain` et `prediction_set` veulent dire ici

Le modèle encodeur `laya-multilingual` (voie « classic ») ne renvoie **pas** `route` / `abstain` / `prediction_set` :
dans `laya` 0.6.0, ces champs viennent de `VegaAgent` (`vegaml=True`, un autre lecteur, 0,8 B). Pour le modèle
fine-tuné, on les calcule donc dans `laya_core.py`, sur le jeu `cal` (621 lignes jamais vues au fit) :
- `abstain` : seuil d'abstention de laya (`fit_abstention_thresholds`, erreur cible 10 %), écrit par `finetune` dans le checkpoint ;
- `prediction_set` : ensemble conforme split à alpha = 0,10 ;
- `route = auto` seulement si la confiance dépasse une bande placée là où la borne basse de Wilson (95 %) de la
  précision atteint 0,95, sinon 0,90. **Sur nos données, aucune bande n'est atteignable : tout part en `review`.**
  Voir RESULTS.md pour pourquoi (classe `AUTRE`).

La voie `VegaAgent` (route natif) a été lancée sur Modal puis arrêtée sans résultat : elle tournait en implémentation
PyTorch de référence (pas de `flash-linear-attention`), trop lente pour l'heure dont on disposait.

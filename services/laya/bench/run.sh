#!/usr/bin/env bash
# Benchmark complet Laya vs TF.js, une commande : bash services/laya/bench/run.sh
#   WITH_29K=1 bash services/laya/bench/run.sh   ajoute (e) : fine-tune sur ~28 000 interventions IDF (≈ +5 min, +0,2 $)
# Prérequis : uv (uvx modal), jeton Modal (~/.modal.toml), Node >= 22.18 (npx tsx pour l'option 29k).
# Passage mesuré sans l'option : 601 s de bout en bout, 1 408 s de jobs Modal L4 ≈ 0,31 $ (voir README).
# Les jobs d'entraînement tournent en parallèle sur Modal ; chaque résultat est écrit dans le volume
# kaoly-laya-cache (bench/*.json) puis rapatrié dans services/laya/out/bench/.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 prepare_data.py
node bench/tfjs_probs.ts
export LAYA_TRAIN_ONLY=1
pids=()
for n in 300 1000 2000; do uvx modal run modal_app.py::train_variant --name lc$n --n-fit $n > out/bench/modal_lc$n.log 2>&1 & pids+=($!); done
uvx modal run modal_app.py::train_variant --name full > out/bench/modal_full.log 2>&1 & pids+=($!)
uvx modal run modal_app.py::train_variant --name temporal --temporal > out/bench/modal_temporal.log 2>&1 & pids+=($!)
uvx modal run modal_app.py::bench_probs --run zeroshot > out/bench/modal_probs_zeroshot.log 2>&1 & pids+=($!)
if [ "${WITH_29K:-0}" = "1" ]; then
  npx -y tsx build_full.ts   # échoue si une ligne du test fixe fuit dans l'entraînement
  uvx modal run modal_app.py::train_variant --name full29k --data /data/full --epochs 1 > out/bench/modal_full29k.log 2>&1 & pids+=($!)
fi
for p in "${pids[@]}"; do wait "$p"; done
# probabilités + latence, cas de robustesse et Lyon sur le modèle `full` réentraîné ci-dessus
uvx modal run modal_app.py::bench_probs --run full > out/bench/modal_probs_classic.log 2>&1
uvx modal run modal_app.py::bench_cases --run full > out/bench/modal_cases.log 2>&1
uvx modal run modal_app.py::lyon --run full > out/bench/modal_lyon.log 2>&1
for f in variant_lc300 variant_lc1000 variant_lc2000 variant_full variant_temporal probs_zeroshot cases_full lyon; do
  uvx modal volume get --force kaoly-laya-cache bench/$f.json out/bench/ > /dev/null
done
if [ "${WITH_29K:-0}" = "1" ]; then
  uvx modal volume get --force kaoly-laya-cache bench/variant_full29k.json out/bench/ > /dev/null
fi
uvx modal volume get --force kaoly-laya-cache bench/probs_full.json out/bench/probs_classic.json > /dev/null
cp out/bench/cases_full.json out/bench/cases_classic.json
uvx modal app list --json > out/bench/apps.json
uv run --no-project --with numpy python3 bench/compute.py

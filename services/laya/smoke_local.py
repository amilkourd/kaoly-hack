"""Essai local CPU/MPS sur un petit échantillon, pour valider l'API (pas un résultat)."""
import json, sys
from laya.train import resolve_checkpoint_dir
import laya_core
base = resolve_checkpoint_dir("convaiinnovations/laya-multilingual")
n = int(sys.argv[1]) if len(sys.argv) > 1 else 240
print(json.dumps(laya_core.run_classic("out/data", base, "out/smoke_classic", epochs=1, limit=n,
                                       micro_batch=8, grad_accum=2, device="cpu"), indent=1))

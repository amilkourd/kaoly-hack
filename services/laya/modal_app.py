"""App Modal : entraînement Laya sur GPU + point d'inférence web (scale to zero).

    python3 services/laya/prepare_data.py                 # JSONL depuis data/ et packages/ml
    cd services/laya
    uvx modal run modal_app.py::train_classic             # fine-tune laya-multilingual (L4)
    uvx modal run modal_app.py::train_vega                # VegaAgent.fit (route natif)
    uvx modal run modal_app.py::lyon                      # applique le modèle classic à Lyon
    uvx modal deploy modal_app.py                         # point d'inférence POST /predict

Les poids (base + fine-tune) restent dans le volume Modal `laya-cache`, jamais dans git.
"""
import json, os
import modal

APP = "kaoly-laya"
HERE = os.path.dirname(os.path.abspath(__file__))

image = (
    modal.Image.debian_slim(python_version="3.11")
    .pip_install("laya==0.6.0", "fastapi[standard]")
    .env({"HF_HOME": "/cache/hf", "TOKENIZERS_PARALLELISM": "false"})
    .add_local_file(os.path.join(HERE, "laya_core.py"), "/root/laya_core.py")
    .add_local_dir(os.path.join(HERE, "out", "data"), "/data")
)
vol = modal.Volume.from_name("kaoly-laya-cache", create_if_missing=True)
app = modal.App(APP, image=image)
CLASSIC_DIR = "/cache/runs/classic"
VEGA_DIR = "/cache/runs/vega"


@app.function(gpu="L4", volumes={"/cache": vol}, timeout=3600)
def train_classic(epochs: int = 4, grad_accum: int = 1):
    import laya_core
    from laya.train import resolve_checkpoint_dir
    base = resolve_checkpoint_dir("convaiinnovations/laya-multilingual")
    res = laya_core.run_classic("/data", base, CLASSIC_DIR, epochs=epochs, micro_batch=16, grad_accum=grad_accum)
    vol.commit()
    return res


@app.function(gpu="L4", volumes={"/cache": vol}, timeout=3600)
def train_vega(limit: int = 0):
    import time
    import numpy as np
    import laya, laya_core
    qs = json.load(open("/data/questions.json"))
    lim = limit or None
    fit = laya_core.read_jsonl("/data/fit.jsonl", lim)
    cal = laya_core.read_jsonl("/data/cal.jsonl", lim)
    test = laya_core.read_jsonl("/data/test.jsonl", lim)
    agent = laya.VegaAgent(vegaml=True, fitted=False)
    t0 = time.time()
    rep = agent.fit([{"state": r["state"], "expected": r["expected"]} for r in fit], qs,
                    calibration_rows=[{"state": r["state"], "expected": r["expected"]} for r in cal])
    fit_s = time.time() - t0
    os.makedirs(VEGA_DIR, exist_ok=True)
    agent.save_calibration(VEGA_DIR)
    vol.commit()
    outs = [agent.predict(r["state"], qs)["answers"][laya_core.QID] for r in test]
    gold = [r["expected"][laya_core.QID] for r in test]
    correct = np.array([o["choice"] == g for o, g in zip(outs, gold)])
    conf = np.array([o.get("answer_confidence", o.get("confidence", 0.0)) for o in outs])
    auto = np.array([o.get("route") == "auto" for o in outs])
    abst = np.array([bool(o.get("abstain")) for o in outs])
    unb = np.array([bool(o.get("unbound")) for o in outs])
    psz = np.array([len(o.get("prediction_set") or []) for o in outs])
    cov = np.array([g in (o.get("prediction_set") or []) for o, g in zip(outs, gold)])
    return {
        "model": "laya.VegaAgent(vegaml=True) — lecteur vegaml gelé + têtes ajustées (fit) + calibrate",
        "n_fit": len(fit), "n_cal": len(cal), "n_test": len(test), "fit_seconds": round(fit_s, 1),
        "fit_report": json.loads(json.dumps(rep, default=str)),
        "test": {"accuracy": round(float(correct.mean()), 4),
                 "ece_15bins": round(laya_core.ece(conf, correct), 4),
                 "auto_share": round(float(auto.mean()), 4),
                 "auto_accuracy": round(float(correct[auto].mean()), 4) if auto.any() else None,
                 "abstain_rate": round(float(abst.mean()), 4),
                 "unbound_rate": round(float(unb.mean()), 4),
                 "mean_set_size": round(float(psz.mean()), 3),
                 "conformal_coverage": round(float(cov.mean()), 4)},
        "example": json.loads(json.dumps(outs[0], default=str)),
    }


@app.function(gpu="L4", volumes={"/cache": vol}, timeout=3600)
def train_office(task: str = "prio", epochs: int = 3):
    """Décision typée du bureau (prio = priorité P1/P2/P3, piece = pièce à commander)."""
    import laya_core
    from laya.train import resolve_checkpoint_dir
    base = resolve_checkpoint_dir("convaiinnovations/laya-multilingual")
    qid = {"prio": "priorite", "piece": "piece"}[task]
    res = laya_core.run_classic("/data/" + task, base, "/cache/runs/office_" + task, epochs=epochs,
                                micro_batch=16, grad_accum=1, qid=qid)
    vol.commit()
    return res


def _load_classic():
    import laya
    agent = laya.load(CLASSIC_DIR)
    routing = json.load(open(os.path.join(CLASSIC_DIR, "routing.json")))
    qs = json.load(open("/data/questions.json"))
    return agent, routing, qs


@app.function(gpu="L4", volumes={"/cache": vol}, timeout=3600)
def lyon():
    import collections
    import laya_core
    agent, routing, qs = _load_classic()
    rows = laya_core.read_jsonl("/data/lyon.jsonl")
    labels, P = laya_core.classic_probs(agent, rows, qs, batch=128)
    dec = [laya_core.classic_decide(p, labels, routing) for p in P]
    n = len(dec)
    route = collections.Counter(d["route"] for d in dec)
    return {"n": n,
            "route_auto": round(route["auto"] / n, 4), "route_review": round(route["review"] / n, 4),
            "abstain_rate": round(sum(d["abstain"] for d in dec) / n, 4),
            "empty_or_multi_set": round(sum(len(d["prediction_set"]) != 1 for d in dec) / n, 4),
            "predicted_label_distribution_auto": dict(collections.Counter(
                d["label"] for d in dec if d["route"] == "auto").most_common()),
            "examples": [dict(id=r["id"], symptome=r["state"]["symptome"], **d) for r, d in list(zip(rows, dec))[:5]]}


@app.cls(gpu="T4", volumes={"/cache": vol}, scaledown_window=120, min_containers=0, timeout=600)
class Predictor:
    @modal.enter()
    def load(self):
        self.agent, self.routing, self.qs = _load_classic()

    @modal.fastapi_endpoint(method="POST", docs=True)
    def predict(self, body: dict):
        import laya_core
        sym = (body.get("symptom") or "").strip()
        if not sym:
            return {"error": "symptom requis"}
        state = {"symptome": sym,
                 "equipement": (body.get("equipmentType") or "inconnu").replace("_", " ")}
        if body.get("equipmentAgeYears") is not None:
            state["age_equipement_ans"] = body["equipmentAgeYears"]
        if body.get("priorHistory") is not None:
            state["interventions_anterieures"] = body["priorHistory"]
        if body.get("season"):
            state["saison"] = body["season"]
        labels, P = laya_core.classic_probs(self.agent, [{"state": state}], self.qs)
        out = laya_core.classic_decide(P[0], labels, self.routing)
        out["model"] = "laya-multilingual fine-tuné (Modal)"
        return out

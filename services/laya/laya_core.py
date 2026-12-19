"""Entraînement + évaluation Laya, partagé entre l'essai local (CPU) et Modal (GPU).

Deux voies, toutes deux de la librairie `laya` (0.6.0) :
- `classic` : fine-tune de convaiinnovations/laya-multilingual (mmBERT, 322 M) avec
  `laya.train.finetune` (objectif RLCD par défaut + température + seuils d'abstention de laya).
  Ce modèle ne renvoie PAS `route` / `prediction_set` : on les calcule ici sur le jeu `cal`
  (conformal split à alpha=0,10 ; bande `auto` placée là où la borne basse de Wilson 95 % de la
  précision dépasse 0,95). C'est notre code, documenté comme tel.
- `vega` : `laya.VegaAgent` (vegaml=True, lecteur 0,8 B gelé + têtes ajustées). `fit` +
  `calibrate` sont ceux de laya ; `route`, `abstain`, `prediction_set`, `unbound` sont ses sorties natives.
"""
import json, math, os, time
import numpy as np

QID = "code_panne"


def read_jsonl(path, limit=None):
    rows = []
    with open(path, encoding="utf-8") as f:
        for line in f:
            if line.strip():
                rows.append(json.loads(line))
                if limit and len(rows) >= limit:
                    break
    return rows


def write_jsonl(rows, path):
    with open(path, "w", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")


def wilson_lb(k, n, z=1.96):
    if n == 0:
        return 0.0
    p = k / n
    d = 1 + z * z / n
    c = p + z * z / (2 * n)
    r = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))
    return (c - r) / d


def ece(conf, correct, bins=15):
    conf, correct = np.asarray(conf), np.asarray(correct, dtype=float)
    edges = np.linspace(0, 1, bins + 1)
    e = 0.0
    for i in range(bins):
        m = (conf > edges[i]) & (conf <= edges[i + 1])
        if m.any():
            e += m.mean() * abs(correct[m].mean() - conf[m].mean())
    return float(e)


def fit_band(conf, correct, target=0.95):
    """Plus petit seuil t tel que la borne basse de Wilson de la précision sur {conf >= t} >= target."""
    conf, correct = np.asarray(conf), np.asarray(correct)
    for t in np.unique(conf):
        m = conf >= t
        if wilson_lb(int(correct[m].sum()), int(m.sum())) >= target:
            return float(t)
    return None


def conformal_qhat(p_true, alpha=0.10):
    s = 1.0 - np.asarray(p_true)
    n = len(s)
    q = min(1.0, math.ceil((n + 1) * (1 - alpha)) / n)
    return float(np.quantile(s, q, method="higher"))


# ------------------------------------------------------------------------------- classic

def classic_probs(agent, rows, questions, batch=64, qid=QID):
    q = questions[qid]
    labels = list(q["criteria"].keys()) if q["type"] == "choice" else [False, True]
    P = []
    for i in range(0, len(rows), batch):
        outs = agent.predict_batch([r["state"] for r in rows[i:i + batch]], questions)
        for o in outs:
            a = o["answers"][qid]
            if q["type"] == "choice":
                P.append([a["probabilities"][l] for l in labels])
            else:
                P.append([1.0 - a["noul"], a["noul"]])
    return labels, np.asarray(P, dtype=float)


def abstain_threshold(agent_dir, k):
    from laya.common import QTYPES, temp_bucket
    cfg = json.load(open(os.path.join(agent_dir, "rl_agent_config.json")))
    thr = (cfg.get("training") or {}).get("abstention_thresholds") or {}
    b = temp_bucket(QTYPES["choice"], k)
    return float(thr.get(b, thr.get("default", 0.0))), thr


def summarize(labels, P, gold, qhat, band, abst_thr):
    pred = P.argmax(1)
    conf = P.max(1)
    y = np.array([labels.index(g) for g in gold])
    correct = pred == y
    abstain = conf < abst_thr
    pset_sizes = (P >= 1 - qhat).sum(1)
    auto = (~abstain) & (conf >= band) if band is not None else np.zeros(len(y), bool)
    covered = P[np.arange(len(y)), y] >= 1 - qhat
    return {
        "n": int(len(y)),
        "accuracy": round(float(correct.mean()), 4),
        "ece_15bins": round(ece(conf, correct), 4),
        "abstain_rate": round(float(abstain.mean()), 4),
        "auto_share": round(float(auto.mean()), 4),
        "auto_accuracy": round(float(correct[auto].mean()), 4) if auto.any() else None,
        "review_accuracy": round(float(correct[~auto].mean()), 4) if (~auto).any() else None,
        "conformal_coverage": round(float(covered.mean()), 4),
        "mean_set_size": round(float(pset_sizes.mean()), 3),
        "singleton_share": round(float((pset_sizes == 1).mean()), 4),
    }


def run_classic(data_dir, base_dir, out_dir, epochs=3, limit=None, micro_batch=16, grad_accum=4, device="auto", qid=QID):
    from laya.train import TrainConfig, finetune
    import laya
    qs = json.load(open(os.path.join(data_dir, "questions.json")))
    fit = read_jsonl(os.path.join(data_dir, "fit.jsonl"), limit)
    cal = read_jsonl(os.path.join(data_dir, "cal.jsonl"), limit and max(60, limit // 4))
    test = read_jsonl(os.path.join(data_dir, "test.jsonl"), limit and max(60, limit // 4))
    tmp = os.path.join(out_dir, "_fit.jsonl")
    os.makedirs(out_dir, exist_ok=True)
    write_jsonl([{"state": r["state"], "questions": qs, "expected": r["expected"]} for r in fit], tmp)
    cfg = TrainConfig(epochs=epochs, micro_batch=micro_batch, grad_accum=grad_accum, loss="soft-ce",
                      calib_max=400, log_every=50)
    t0 = time.time()
    summary = finetune(tmp, base_dir, out_dir, cfg, device=device)
    train_s = time.time() - t0
    agent = laya.load(out_dir, device=None if device == "auto" else device)
    labels, Pc = classic_probs(agent, cal, qs, qid=qid)
    labels, Pt = classic_probs(agent, test, qs, qid=qid)
    gold_c = [r["expected"][qid] for r in cal]
    gold_t = [r["expected"][qid] for r in test]
    yc = np.array([labels.index(g) for g in gold_c])
    qhat = conformal_qhat(Pc[np.arange(len(yc)), yc], 0.10)
    band = fit_band(Pc.max(1), Pc.argmax(1) == yc, 0.95)
    abst_thr, thr_map = abstain_threshold(out_dir, len(labels)) if qs[qid]["type"] == "choice" else (0.0, {})
    import collections
    maj = collections.Counter(gold_t).most_common(1)[0]
    res = {
        "question": qid, "majority_baseline_test": {"label": str(maj[0]), "accuracy": round(maj[1] / len(gold_t), 4)},
        "model": "convaiinnovations/laya-multilingual (fine-tune laya.train.finetune, loss=soft-ce)",
        "epochs": epochs, "n_fit": len(fit), "n_cal": len(cal), "n_test": len(test),
        "train_seconds": round(train_s, 1), "epoch_loss": summary.get("epoch_loss"),
        "temperature": summary.get("temperature"),
        "laya_abstention_thresholds": thr_map, "abstain_threshold_used": abst_thr,
        "conformal_qhat_alpha0.10": qhat, "auto_band_threshold_p95": band,
        "cal": summarize(labels, Pc, gold_c, qhat, band, abst_thr),
        "test": summarize(labels, Pt, gold_t, qhat, band, abst_thr),
    }
    json.dump({"labels": [str(l) for l in labels], "qhat": qhat, "band": band, "abstain_threshold": abst_thr},
              open(os.path.join(out_dir, "routing.json"), "w"))
    return res


def classic_decide(P_row, labels, routing):
    """Une prédiction classic -> la sortie du point d'inférence."""
    p = np.asarray(P_row)
    order = np.argsort(-p)
    conf = float(p[order[0]])
    qhat, band, thr = routing["qhat"], routing["band"], routing["abstain_threshold"]
    abstain = conf < thr
    auto = (not abstain) and band is not None and conf >= band
    return {
        "label": labels[order[0]], "confidence": round(conf, 4),
        "top": [{"label": labels[i], "confidence": round(float(p[i]), 4)} for i in order[:3]],
        "route": "auto" if auto else "review", "abstain": bool(abstain),
        "prediction_set": [labels[i] for i in order if p[i] >= 1 - qhat],
    }

"""Benchmark Laya vs réseau TF.js — calcule toutes les mesures à partir des probabilités réelles.

Entrées (services/laya/out/bench/, produites par bench/run.sh) :
  probs_tfjs.json, cases_tfjs.json           node bench/tfjs_probs.ts (rejoue packages/ml/model/model.json)
  probs_zeroshot.json, probs_classic.json    Modal bench_probs (probabilités + latence L4 batch 1)
  variant_<nom>.json                         Modal train_variant (full, lc300, lc1000, lc2000, temporal)
  cases_classic.json                         Modal bench_cases
  apps.json                                  `uvx modal app list --json` (durées des jobs, pour le coût)
Sorties : services/laya/bench/results.json (modèles × mesures) et services/laya/bench/RESULTS.md
Usage : python3 services/laya/bench/compute.py
"""
import collections, datetime, json, math, os, sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "out", "bench")
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
L4_USD_PER_HOUR = 0.80  # tarif public Modal L4 (approximatif, à vérifier sur modal.com/pricing)


def load(name):
    p = os.path.join(OUT, name)
    return json.load(open(p)) if os.path.exists(p) else None


ds = json.load(open(os.path.join(ROOT, "packages/ml/data/dataset.json")))
LABELS = ds["labels"]
gold = {i["id"]: i["label"] for i in ds["items"]}
test_ids = [i["id"] for i in ds["items"] if i["split"] == "test"]
train_labels = [i["label"] for i in ds["items"] if i["split"] == "train"]


def aligned(run):
    """Matrice de probabilités (n_test × 14) dans l'ordre de test_ids et de LABELS."""
    idx = {i: k for k, i in enumerate(run["test_ids"])}
    P = np.asarray(run["test_probs"], dtype=float)
    cols = [run["labels"].index(l) for l in LABELS]
    return P[[idx[i] for i in test_ids]][:, cols]


def wilson_lb(k, n, z=1.96):
    if n == 0:
        return 0.0
    p = k / n
    return (p + z * z / (2 * n) - z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / (1 + z * z / n)


def metrics(P, ids=None, routing=None):
    ids = ids or test_ids
    y = np.array([LABELS.index(gold[i]) for i in ids])
    pred, conf = P.argmax(1), P.max(1)
    ok = pred == y
    K = len(LABELS)
    cm = np.zeros((K, K), int)
    for a, b in zip(y, pred):
        cm[a, b] += 1
    per, f1s = {}, []
    for k, l in enumerate(LABELS):
        tp, sup, npred = cm[k, k], cm[k].sum(), cm[:, k].sum()
        prec = tp / npred if npred else 0.0
        rec = tp / sup if sup else 0.0
        f1 = 2 * prec * rec / (prec + rec) if prec + rec else 0.0
        f1s.append(f1)
        per[l] = {"support": int(sup), "recall": round(float(rec), 4), "precision": round(float(prec), 4),
                  "f1": round(float(f1), 4)}
    edges = np.linspace(0, 1, 11)
    rel, ece = [], 0.0
    for b in range(10):
        m = (conf > edges[b]) & (conf <= edges[b + 1]) if b else (conf >= 0) & (conf <= edges[1])
        if m.any():
            ece += m.mean() * abs(ok[m].mean() - conf[m].mean())
            rel.append({"bin": "%.1f-%.1f" % (edges[b], edges[b + 1]), "n": int(m.sum()),
                        "mean_confidence": round(float(conf[m].mean()), 4), "accuracy": round(float(ok[m].mean()), 4)})
    order = np.argsort(-conf, kind="stable")
    curve = []
    for cov in (0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0):
        n = max(1, int(round(cov * len(y))))
        curve.append({"coverage": cov, "accuracy": round(float(ok[order[:n]].mean()), 4)})
    # Plus grande couverture où la borne basse de Wilson 95 % de la précision reste >= 90 %
    # (diagnostic a posteriori sur le test, pour comparer les modèles ; ce n'est pas un seuil de prod).
    best90 = 0.0
    for n in range(20, len(y) + 1):
        if wilson_lb(int(ok[order[:n]].sum()), n) >= 0.90:
            best90 = n / len(y)
    out = {"n": int(len(y)), "accuracy": round(float(ok.mean()), 4), "macro_f1": round(float(np.mean(f1s)), 4),
           "ece_10bins": round(float(ece), 4), "reliability_10bins": rel, "coverage_accuracy": curve,
           "max_coverage_at_wilson90_posthoc": round(best90, 4),
           "per_code": per, "confusion": {"labels": LABELS, "matrix": cm.tolist()}}
    if routing:
        auto = conf >= routing["band"] if routing.get("band") is not None else np.zeros(len(y), bool)
        abst = conf < routing.get("abstain_threshold", 0.0)
        qhat = routing["qhat"]
        sets = P >= 1 - qhat
        out["selective"] = {
            "route_rule": "auto si confiance >= seuil de bande placé sur le jeu cal (borne basse Wilson 95 %% de la précision >= %s)" % routing.get("target_precision"),
            "band_threshold": routing.get("band"), "target_precision": routing.get("target_precision"),
            "auto_share": round(float(auto.mean()), 4),
            "auto_accuracy": round(float(ok[auto].mean()), 4) if auto.any() else None,
            "abstain_threshold_laya": routing.get("abstain_threshold"),
            "abstain_rate": round(float(abst.mean()), 4),
            "conformal_alpha": 0.10, "conformal_coverage": round(float(sets[np.arange(len(y)), y].mean()), 4),
            "mean_set_size": round(float(sets.sum(1).mean()), 3)}
    return out


APPS = {a["app_id"]: a for a in (load("apps.json") or [])}


def job_seconds(log):
    """Durée bout en bout du job Modal (création → arrêt de l'app, `modal app list --json`) :
    image, téléchargement du modèle, entraînement, évaluation. C'est ce qui est facturé."""
    import re
    p = os.path.join(OUT, "..", log) if not os.path.exists(os.path.join(OUT, log)) else os.path.join(OUT, log)
    if not os.path.exists(p):
        return None
    ids = re.findall(r"apps/[^/]+/main/(ap-[A-Za-z0-9]+)", open(p, errors="replace").read())
    a = APPS.get(ids[-1]) if ids else None
    if not a or not a.get("stopped_at"):
        return None
    f = lambda t: datetime.datetime.fromisoformat(t)
    return round((f(a["stopped_at"]) - f(a["created_at"])).total_seconds())


def strip(m):
    return {k: v for k, v in m.items() if k not in ("per_code", "confusion", "reliability_10bins", "coverage_accuracy")}


models, notes = {}, []
# (a) classe majoritaire du jeu d'entraînement
maj = collections.Counter(train_labels).most_common(1)[0][0]
Pm = np.zeros((len(test_ids), len(LABELS)))
Pm[:, LABELS.index(maj)] = 1.0
models["a_majority"] = {"name": "Classe majoritaire (%s)" % maj, **metrics(Pm)}

tf = load("probs_tfjs.json")
if tf:
    models["b_tfjs"] = {"name": "Réseau TF.js 157→32→16→14 (rejoué depuis model.json)", "source": tf["source"],
                        "latency_ms": tf["latency_ms"], "train": {"examples": 4078, "note": "entraîné par ml-data dans le navigateur/Node, coût négligeable"},
                        **metrics(aligned(tf))}
zs = load("probs_zeroshot.json")
if zs:
    models["c_laya_zeroshot"] = {"name": "Laya multilingue sans entraînement (zéro-shot, 14 codes en options)",
                                 "source": zs["source"], "latency_ms": zs["latency_ms"], **metrics(aligned(zs))}

full = load("variant_full.json") or load("run_classic.json")
cl = load("probs_classic.json")
routing = None
if full:
    routing = {"band": full["band_threshold_p95"] if full.get("band_threshold_p95") is not None else full.get("band_threshold_p90"),
               "target_precision": full.get("route_target_precision"), "qhat": full["conformal_qhat_alpha0.10"],
               "abstain_threshold": full.get("abstain_threshold_used", 0.0)}
src_d = full if (full and "test_probs" in full) else cl
if src_d:
    entry = {"name": "Laya multilingue fine-tuné (3 457 fit + 621 cal = les 4 078 exemples d'entraînement)",
             **metrics(aligned(src_d), routing=routing)}
    if cl:
        entry["latency_ms"] = cl["latency_ms"]
    if full:
        secs = full.get("train_seconds")
        job = job_seconds("modal_full.log") or job_seconds("modal_classic.log")
        entry["train"] = {"examples_fit": full.get("n_fit") or 3457, "examples_cal": full.get("n_cal"), "epochs": full.get("epochs") or 4,
                          "train_seconds": secs, "modal_job_seconds": job, "gpu": "Modal L4",
                          "cost_usd_approx": round((job or secs) / 3600 * L4_USD_PER_HOUR, 3) if (job or secs) else None}
    models["d_laya_finetuned"] = entry

# Courbe d'apprentissage
curve = []
for name in ("lc300", "lc1000", "lc2000", "full"):
    v = load("variant_%s.json" % name) or load("run_%s.json" % name)
    if v and "test_probs" in v:
        v.setdefault("n_fit", {"lc300": 300, "lc1000": 1000, "lc2000": 2000}.get(name))
        m = metrics(aligned(v))
        curve.append({"variant": name, "n_fit": v.get("n_fit"), "accuracy": m["accuracy"], "macro_f1": m["macro_f1"],
                      "train_seconds": v.get("train_seconds"), "modal_job_seconds": job_seconds("modal_%s.log" % name)})

# Test temporel : fit 2024-2025 seulement, évalué sur les lignes 2026 du jeu de test fixe
temporal = None
tv = load("variant_temporal.json") or load("run_temporal.json")
if tv and "test_probs" not in tv:
    tv = None
ids26 = [i for i in test_ids if "-2026-" in i]
if tv:
    idx = {i: k for k, i in enumerate(test_ids)}
    rows = [idx[i] for i in ids26]
    temporal = {"test_rows_2026": len(ids26), "n_fit_2024_2025": tv.get("n_fit") or sum(
                    1 for l in open(os.path.join(HERE, "..", "out", "data", "fit.jsonl")) if "-2026-" not in json.loads(l)["id"]),
                "laya_trained_2024_2025": strip(metrics(aligned(tv)[rows], ids26))}
    if src_d:
        temporal["laya_trained_all"] = strip(metrics(aligned(src_d)[rows], ids26))
    if tf:
        temporal["tfjs_trained_all_same_rows"] = strip(metrics(aligned(tf)[rows], ids26))

# Robustesse
rob = {}
for run in ("classic", "tfjs"):
    c = load("cases_%s.json" % run)
    if not c:
        continue
    cs = c["cases"]
    r = {}
    for kind in ("typo", "abreviation"):
        sub = [x for x in cs if x["kind"] == kind]
        r[kind] = {"n": len(sub), "correct": sum(x["label"] == x["expected"] for x in sub)}
    oos = [x for x in cs if x["kind"] == "hors_perimetre" and x["expected"] is None]
    r["hors_perimetre"] = {"n": len(oos),
                           "routed_review": sum(x.get("route") == "review" for x in oos) if run == "classic" else None,
                           "abstained": sum(bool(x.get("abstain")) for x in oos) if run == "classic" else None,
                           "predicted": [x["label"] for x in oos]}
    r["cases"] = cs
    rob[run] = r

lyon = load("lyon.json")

results = {
    "generatedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
    "testSet": {"n": len(test_ids), "source": "packages/ml/data/dataset.json, split == test (hash fixe de l'id)", "labels": LABELS},
    "models": models, "learningCurve": curve, "temporal": temporal, "robustness": rob,
    "lyon": None if not lyon else {k: v for k, v in lyon.items() if k != "examples"},
    "versions": {"laya": (zs or cl or {}).get("laya_version"), "python": sys.version.split()[0], "numpy": np.__version__},
    "seed": 0,
}
json.dump(results, open(os.path.join(HERE, "results.json"), "w"), ensure_ascii=False, indent=1)


def pct(x):
    return "—" if x is None else "%.1f %%" % (100 * x)


L = ["# Benchmark Laya — diagnostic symptôme → code de panne", "",
     "Généré par `python3 services/laya/bench/compute.py` le %s. Chaque chiffre vient de `bench/results.json`." % results["generatedAt"],
     "Jeu de test FIXE : %d interventions IDF (`split == \"test\"` de packages/ml/data/dataset.json), jamais vues à l'entraînement." % len(test_ids), "",
     "## Comparatif (mêmes 1 163 lignes)", "",
     "| Modèle | Précision | F1 macro | ECE (10 tranches) | Couverture max à ≥ 90 % (Wilson, a posteriori) | Latence médiane / p95 |",
     "|---|---|---|---|---|---|"]
for k, m in models.items():
    lat = m.get("latency_ms")
    L.append("| %s | %s | %.3f | %.3f | %s | %s |" % (m["name"], pct(m["accuracy"]), m["macro_f1"], m["ece_10bins"],
             pct(m["max_coverage_at_wilson90_posthoc"]),
             "%.2f / %.2f ms (%s)" % (lat["median"], lat["p95"], lat["device"]) if lat else "—"))
d = models.get("d_laya_finetuned")
if d and d.get("selective"):
    s = d["selective"]
    L += ["", "## Décision sélective de Laya fine-tuné", "",
          "- Règle `route` : %s ; seuil = %s." % (s["route_rule"], s["band_threshold"]),
          "- Part routée `auto` : %s ; précision sur cette part : %s." % (pct(s["auto_share"]), pct(s["auto_accuracy"])),
          "- Abstention (seuil de laya `fit_abstention_thresholds`, erreur cible 10 %%, seuil %s) : %s." % (s["abstain_threshold_laya"], pct(s["abstain_rate"])),
          "- Ensemble conforme à alpha = 0,10 : couverture %s, taille moyenne %s." % (pct(s["conformal_coverage"]), s["mean_set_size"])]
    if d.get("train"):
        t = d["train"]
        L.append("- Entraînement : %s exemples fit, %s époques ; job Modal bout en bout %s s (entraînement seul : %s s) sur %s ≈ %s $ (tarif L4 approx. %.2f $/h)." % (
            t["examples_fit"], t["epochs"], t["modal_job_seconds"], t["train_seconds"], t["gpu"], t["cost_usd_approx"], L4_USD_PER_HOUR))
L += ["", "## Courbe couverture → précision (on garde les prédictions les plus sûres)", "",
      "| Couverture | " + " | ".join(m["name"].split(" (")[0] for m in models.values() if not m["name"].startswith("Classe")) + " |",
      "|---|" + "---|" * sum(1 for m in models.values() if not m["name"].startswith("Classe"))]
for i, cov in enumerate((0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0)):
    L.append("| %d %% | " % (cov * 100) + " | ".join(pct(m["coverage_accuracy"][i]["accuracy"]) for m in models.values() if not m["name"].startswith("Classe")) + " |")
if curve:
    L += ["", "## Courbe d'apprentissage (Laya fine-tuné, même test)", "", "| Exemples fit | Précision | F1 macro | Job Modal (bout en bout) |", "|---|---|---|---|"]
    for c in curve:
        L.append("| %s | %s | %.3f | %s s |" % (c["n_fit"] or 3457, pct(c["accuracy"]), c["macro_f1"], c["modal_job_seconds"] or c["train_seconds"]))
if temporal:
    L += ["", "## Test temporel (fit 2024-2025, test = %d lignes 2026 du jeu fixe)" % temporal["test_rows_2026"], ""]
    for k, v in temporal.items():
        if isinstance(v, dict):
            L.append("- %s : précision %s, F1 macro %.3f" % (k, pct(v["accuracy"]), v["macro_f1"]))
if rob:
    L += ["", "## Robustesse (bench/robustness_cases.jsonl, %d cas écrits à la main)" % len(next(iter(rob.values()))["cases"]), "",
          "| Modèle | Fautes de frappe | Abréviations | Hors périmètre routés `review` |", "|---|---|---|---|"]
    for run, r in rob.items():
        h = r["hors_perimetre"]
        L.append("| %s | %d/%d | %d/%d | %s |" % ("Laya fine-tuné" if run == "classic" else "TF.js", r["typo"]["correct"], r["typo"]["n"],
                 r["abreviation"]["correct"], r["abreviation"]["n"],
                 "%s/%d (codes prédits : %s)" % (h["routed_review"], h["n"], ", ".join(h["predicted"])) if h["routed_review"] is not None
                 else "pas de `route` (codes prédits : %s)" % ", ".join(h["predicted"])))
if d:
    L += ["", "## Précision par code (Laya fine-tuné vs TF.js)", "", "| Code | Effectif | Rappel Laya | Rappel TF.js |", "|---|---|---|---|"]
    for l in LABELS:
        L.append("| %s | %d | %s | %s |" % (l, d["per_code"][l]["support"], pct(d["per_code"][l]["recall"]),
                 pct(models["b_tfjs"]["per_code"][l]["recall"]) if "b_tfjs" in models else "—"))
if lyon:
    L += ["", "## Lyon (aucune étiquette : statistiques descriptives seulement)", "",
          "- %d bons avec « Panne signalée » ; `auto` %s, `review` %s, abstention %s." % (lyon["n"], pct(lyon["route_auto"]), pct(lyon["route_review"]), pct(lyon["abstain_rate"])),
          "- Codes prédits parmi les `auto` : %s" % lyon.get("predicted_label_distribution_auto")]
L += ["", "Versions : %s. Graine 0." % json.dumps(results["versions"])]
open(os.path.join(HERE, "RESULTS.md"), "w").write("\n".join(L) + "\n")
print("\n".join(L))

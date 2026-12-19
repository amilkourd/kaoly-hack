"""Benchmark Laya vs réseau TF.js — calcule toutes les mesures à partir des probabilités réelles.

Entrées (services/laya/out/bench/, produites par bench/run.sh) :
  probs_tfjs.json, cases_tfjs.json           node bench/tfjs_probs.ts (rejoue packages/ml/model/model.json)
  probs_zeroshot.json, probs_classic.json    Modal bench_probs (probabilités + latence L4 batch 1)
  variant_<nom>.json                         Modal train_variant (full, lc300, lc1000, lc2000, temporal, full29k)
  cases_classic.json, lyon.json              Modal bench_cases / lyon
  apps.json                                  `uvx modal app list --json` (durées des jobs, pour le coût)
Sorties : services/laya/bench/results.json (modèles × mesures, libellés en anglais pour le Labo)
          et services/laya/bench/RESULTS.md (français).
Usage : python3 services/laya/bench/compute.py

Les lignes de test sont alignées PAR POSITION (ordre de dataset.json) : les données source contiennent
8 identifiants d'intervention en double dans le test (1 163 lignes, 1 155 identifiants).
"""
import collections, datetime, hashlib, json, math, os, re, sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "out", "bench")
ROOT = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
L4_USD_PER_HOUR = 0.80  # tarif public Modal L4 (approximatif, à vérifier sur modal.com/pricing)
TARGET = 0.90           # précision visée pour `route = auto` (borne basse de Wilson 95 %)


def load(name):
    p = os.path.join(OUT, name)
    return json.load(open(p)) if os.path.exists(p) else None


ds = json.load(open(os.path.join(ROOT, "packages/ml/data/dataset.json")))
LABELS = ds["labels"]
TEST = [i for i in ds["items"] if i["split"] == "test"]
test_ids = [i["id"] for i in TEST]
Y = np.array([LABELS.index(i["label"]) for i in TEST])
ALL = list(range(len(TEST)))
NOT_AUTRE = [k for k in ALL if TEST[k]["label"] != "AUTRE"]
ROWS_2026 = [k for k in ALL if "-2026-" in TEST[k]["id"]]
train_labels = [i["label"] for i in ds["items"] if i["split"] == "train"]


def aligned(run):
    """Matrice de probabilités (n_test × 14), dans l'ordre de dataset.json et de LABELS."""
    if list(run["test_ids"]) != test_ids:
        raise SystemExit("test_ids de %s pas dans l'ordre de dataset.json" % run.get("run", run.get("source")))
    P = np.asarray(run["test_probs"], dtype=float)
    return P[:, [run["labels"].index(l) for l in LABELS]]


def wilson_lb(k, n, z=1.96):
    if n == 0:
        return 0.0
    p = k / n
    return (p + z * z / (2 * n) - z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / (1 + z * z / n)


def fit_band(conf, ok, target=TARGET):
    for t in np.unique(conf):
        m = conf >= t
        if wilson_lb(int(ok[m].sum()), int(m.sum())) >= target:
            return float(t)
    return None


def route_crossfit(P, rows):
    """`route = auto` validé en croisé : le seuil est placé sur une moitié des lignes (borne basse de Wilson
    de la précision >= TARGET) et appliqué à l'autre moitié, puis l'inverse. Même procédure pour tous les modèles."""
    rows = np.asarray(rows)
    half = np.array([int(hashlib.md5(("%s#%d" % (test_ids[k], k)).encode()).hexdigest(), 16) % 2 for k in rows])
    conf, ok = P[rows].max(1), P[rows].argmax(1) == Y[rows]
    auto = np.zeros(len(rows), bool)
    bands = []
    for h in (0, 1):
        t = fit_band(conf[half == h], ok[half == h])
        bands.append(t)
        if t is not None:
            auto[half != h] |= conf[half != h] >= t
    return {"rule": "threshold fitted on one half (Wilson 95%% lower bound of precision >= %.2f), applied to the other half, and vice versa" % TARGET,
            "n": int(len(rows)), "thresholds": bands,
            "auto_share": round(float(auto.mean()), 4),
            "auto_accuracy": round(float(ok[auto].mean()), 4) if auto.any() else None}


def metrics(P, rows=ALL, routing=None):
    rows = list(rows)
    Pr, y = P[rows], Y[rows]
    pred, conf = Pr.argmax(1), Pr.max(1)
    ok = pred == y
    K = len(LABELS)
    cm = np.zeros((K, K), int)
    for a, b in zip(y, pred):
        cm[a, b] += 1
    present = [k for k in range(K) if cm[k].sum() > 0]
    per, f1s = {}, []
    for k, l in enumerate(LABELS):
        tp, sup, npred = cm[k, k], cm[k].sum(), cm[:, k].sum()
        prec = tp / npred if npred else 0.0
        rec = tp / sup if sup else 0.0
        f1 = 2 * prec * rec / (prec + rec) if prec + rec else 0.0
        if k in present:
            f1s.append(f1)
        per[l] = {"support": int(sup), "recall": round(float(rec), 4), "precision": round(float(prec), 4), "f1": round(float(f1), 4)}
    edges = np.linspace(0, 1, 11)
    rel, ece = [], 0.0
    for b in range(10):
        m = (conf > edges[b]) & (conf <= edges[b + 1]) if b else (conf <= edges[1])
        if m.any():
            ece += m.mean() * abs(ok[m].mean() - conf[m].mean())
            rel.append({"bin": "%.1f-%.1f" % (edges[b], edges[b + 1]), "n": int(m.sum()),
                        "mean_confidence": round(float(conf[m].mean()), 4), "accuracy": round(float(ok[m].mean()), 4)})
    order = np.argsort(-conf, kind="stable")
    curve = []
    for cov in (0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0):
        n = max(1, int(round(cov * len(y))))
        curve.append({"coverage": cov, "accuracy": round(float(ok[order[:n]].mean()), 4)})
    out = {"n": int(len(y)), "accuracy": round(float(ok.mean()), 4), "macro_f1": round(float(np.mean(f1s)), 4),
           "ece_10bins": round(float(ece), 4), "reliability_10bins": rel, "coverage_accuracy": curve,
           "per_code": per, "confusion": {"labels": LABELS, "matrix": cm.tolist()}}
    if routing:
        auto = conf >= routing["band"] if routing.get("band") is not None else np.zeros(len(y), bool)
        abst = conf < (routing.get("abstain_threshold") or 0.0)
        sets = Pr >= 1 - routing["qhat"]
        out["selective"] = {
            "route_rule": "auto if confidence >= band fitted on the held-out calibration rows (Wilson 95%% lower bound of precision >= %s); computed by our code, not returned by the encoder model" % routing.get("target_precision"),
            "band_threshold": routing.get("band"), "target_precision": routing.get("target_precision"),
            "auto_share": round(float(auto.mean()), 4),
            "auto_accuracy": round(float(ok[auto].mean()), 4) if auto.any() else None,
            "abstain_threshold_laya": routing.get("abstain_threshold"),
            "abstain_rate": round(float(abst.mean()), 4),
            "conformal_alpha": 0.10, "conformal_coverage": round(float(sets[np.arange(len(y)), y].mean()), 4),
            "mean_set_size": round(float(sets.sum(1).mean()), 3)}
    return out


def strip(m):
    return {k: v for k, v in m.items() if k not in ("per_code", "confusion", "reliability_10bins", "coverage_accuracy")}


def excluding_autre(P):
    m = strip(metrics(P, NOT_AUTRE))
    return {"description": "test rows whose true label is not AUTRE (13 real fault codes); predicting AUTRE counts as an error",
            "n": m["n"], "accuracy": m["accuracy"], "macro_f1": m["macro_f1"], "ece_10bins": m["ece_10bins"],
            "route_crossfit": route_crossfit(P, NOT_AUTRE)}


APPS = {a["app_id"]: a for a in (load("apps.json") or [])}


def job_seconds(log):
    """Durée bout en bout du job Modal (création → arrêt de l'app) : image, modèle, entraînement, évaluation."""
    for p in (os.path.join(OUT, log), os.path.join(OUT, "..", log)):
        if os.path.exists(p):
            ids = re.findall(r"apps/[^/]+/main/(ap-[A-Za-z0-9]+)", open(p, errors="replace").read())
            a = APPS.get(ids[-1]) if ids else None
            if a and a.get("stopped_at"):
                f = datetime.datetime.fromisoformat
                return round((f(a["stopped_at"]) - f(a["created_at"])).total_seconds())
    return None


def routing_of(v):
    if not v:
        return None
    band = v.get("band_threshold_p95") if v.get("band_threshold_p95") is not None else v.get("band_threshold_p90")
    return {"band": band, "target_precision": v.get("route_target_precision"), "qhat": v["conformal_qhat_alpha0.10"],
            "abstain_threshold": v.get("abstain_threshold_used", 0.0)}


def train_info(v, log):
    secs = v.get("train_seconds")
    job = job_seconds(log)
    return {"examples_fit": v.get("n_fit"), "examples_cal": v.get("n_cal"), "epochs": v.get("epochs"),
            "train_seconds": secs, "modal_job_seconds": job, "gpu": "Modal L4",
            "cost_usd_approx": round((job or secs) / 3600 * L4_USD_PER_HOUR, 3) if (job or secs) else None}


models = {}
maj = collections.Counter(train_labels).most_common(1)[0][0]
Pm = np.zeros((len(TEST), len(LABELS)))
Pm[:, LABELS.index(maj)] = 1.0
models["a_majority"] = {"name": "Majority class (%s)" % maj, **metrics(Pm)}

tf = load("probs_tfjs.json")
if tf:
    P = aligned(tf)
    models["b_tfjs"] = {"name": "TF.js network 157-32-16-14 (replayed from model.json)", "source": tf["source"],
                        "latency_ms": tf["latency_ms"],
                        "train": {"examples_fit": 4078, "note": "trained by ml-data in Node/browser in seconds; cost negligible"},
                        **metrics(P), "excluding_autre": excluding_autre(P), "route_crossfit": route_crossfit(P, ALL)}
zs = load("probs_zeroshot.json")
if zs:
    models["c_laya_zeroshot"] = {"name": "Laya multilingual, no training (zero-shot, 14 codes as options)",
                                 "source": zs["source"], "latency_ms": zs["latency_ms"], **metrics(aligned(zs))}

full = load("variant_full.json")
cl = load("probs_classic.json")
if full:
    P = aligned(full)
    entry = {"name": "Laya multilingual fine-tuned on Modal (%s fit + %s calibration rows = the 4,078 training examples)" % (full.get("n_fit"), full.get("n_cal")),
             **metrics(P, routing=routing_of(full)), "excluding_autre": excluding_autre(P), "route_crossfit": route_crossfit(P, ALL),
             "train": train_info(full, "modal_full.log")}
    if cl:
        entry["latency_ms"] = cl["latency_ms"]
    models["d_laya_finetuned"] = entry

f29 = load("variant_full29k.json")
if f29:
    P = aligned(f29)
    models["e_laya_full29k"] = {
        "name": "Laya multilingual fine-tuned on all labelled IDF interventions except the test set (%s fit + %s calibration rows, %s epoch)" % (f29.get("n_fit"), f29.get("n_cal"), f29.get("epochs")),
        "note": "no TF.js equivalent trained on the same rows (requested from ml-data in docs/REQUESTS.md)",
        **metrics(P, routing=routing_of(f29)), "excluding_autre": excluding_autre(P), "route_crossfit": route_crossfit(P, ALL),
        "train": train_info(f29, "modal_full29k.log")}
    if cl:
        models["e_laya_full29k"]["latency_ms"] = dict(cl["latency_ms"], note="measured on model (d): same architecture and size")

curve = []
for name, n in (("lc300", 300), ("lc1000", 1000), ("lc2000", 2000), ("full", None), ("full29k", None)):
    v = load("variant_%s.json" % name)
    if v:
        m = metrics(aligned(v))
        curve.append({"variant": name, "n_fit": v.get("n_fit") or n, "epochs": v.get("epochs"), "accuracy": m["accuracy"],
                      "macro_f1": m["macro_f1"], "train_seconds": v.get("train_seconds"),
                      "modal_job_seconds": job_seconds("modal_%s.log" % name)})

temporal = None
tv = load("variant_temporal.json")
if tv:
    temporal = {"description": "Laya trained on 2024-2025 interventions only, evaluated on the 2026 rows of the fixed test set",
                "test_rows_2026": len(ROWS_2026), "n_fit_2024_2025": tv.get("n_fit"),
                "laya_trained_2024_2025": strip(metrics(aligned(tv), ROWS_2026))}
    if full:
        temporal["laya_trained_all"] = strip(metrics(aligned(full), ROWS_2026))
    if tf:
        temporal["tfjs_trained_all_same_rows"] = strip(metrics(aligned(tf), ROWS_2026))

KIND_EN = {"typo": "typos", "abreviation": "technician abbreviations", "hors_perimetre": "out of scope"}
rob = {}
for run in ("classic", "tfjs"):
    c = load("cases_%s.json" % run)
    if not c:
        continue
    cs = c["cases"]
    r = {"model": "Laya fine-tuned" if run == "classic" else "TF.js network"}
    for kind in ("typo", "abreviation"):
        sub = [x for x in cs if x["kind"] == kind]
        r[kind] = {"label": KIND_EN[kind], "n": len(sub), "correct": sum(x["label"] == x["expected"] for x in sub)}
    oos = [x for x in cs if x["kind"] == "hors_perimetre" and x["expected"] is None]
    r["hors_perimetre"] = {"label": KIND_EN["hors_perimetre"], "n": len(oos),
                           "routed_review": sum(x.get("route") == "review" for x in oos) if run == "classic" else None,
                           "abstained": sum(bool(x.get("abstain")) for x in oos) if run == "classic" else None,
                           "predicted": [x["label"] for x in oos]}
    r["cases"] = cs
    rob[run] = r

lyon = load("lyon.json")
results = {
    "generatedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
    "generatedBy": "bash services/laya/bench/run.sh (then python3 services/laya/bench/compute.py)",
    "testSet": {"n": len(TEST), "distinct_ids": len(set(test_ids)),
                "source": "packages/ml/data/dataset.json, split == test (fixed hash of the id), never seen in training",
                "labels": LABELS, "n_excluding_autre": len(NOT_AUTRE)},
    "models": models, "learningCurve": curve, "temporal": temporal, "robustness": rob,
    "lyon": None if not lyon else dict({k: v for k, v in lyon.items() if k != "examples"},
                                       description="Lyon tickets have no fault code: descriptive statistics only, no accuracy"),
    "versions": {"laya": (zs or cl or {}).get("laya_version"), "python": sys.version.split()[0], "numpy": np.__version__},
    "seed": 0,
}
json.dump(results, open(os.path.join(HERE, "results.json"), "w"), ensure_ascii=False, indent=1)


def pct(x):
    return "—" if x is None else "%.1f %%" % (100 * x)


FR = {"a_majority": "(a) Classe majoritaire (%s)" % maj, "b_tfjs": "(b) Réseau TF.js 157→32→16→14, rejoué depuis model.json",
      "c_laya_zeroshot": "(c) Laya multilingue sans entraînement (zéro-shot)",
      "d_laya_finetuned": "(d) Laya fine-tuné sur les 4 078 exemples d'entraînement",
      "e_laya_full29k": "(e) Laya fine-tuné sur toutes les interventions IDF étiquetées hors test"}
L = ["# Benchmark Laya — diagnostic symptôme → code de panne", "",
     "Généré par `bash services/laya/bench/run.sh` (dernière étape : `python3 services/laya/bench/compute.py`) le %s." % results["generatedAt"],
     "Chaque chiffre vient de `bench/results.json`. Jeu de test FIXE : %d interventions IDF (`split == \"test\"` de packages/ml/data/dataset.json, %d identifiants distincts : 8 sont en double dans les données source), jamais vues à l'entraînement." % (len(TEST), len(set(test_ids))), "",
     "## Comparatif (mêmes 1 163 lignes)", "",
     "| Modèle | Précision | F1 macro | ECE (10 tranches) | Hors AUTRE : précision / F1 | `auto` à ≥ 90 % (validation croisée) | Latence médiane / p95 |",
     "|---|---|---|---|---|---|---|"]
for k, m in models.items():
    lat = m.get("latency_ms")
    ex = m.get("excluding_autre")
    rc = m.get("route_crossfit")
    L.append("| %s | %s | %.3f | %.3f | %s | %s | %s |" % (
        FR.get(k, m["name"]), pct(m["accuracy"]), m["macro_f1"], m["ece_10bins"],
        "%s / %.3f" % (pct(ex["accuracy"]), ex["macro_f1"]) if ex else "—",
        "%s (précision %s)" % (pct(rc["auto_share"]), pct(rc["auto_accuracy"])) if rc else "—",
        "%.2f / %.2f ms (%s)" % (lat["median"], lat["p95"], lat["device"]) if lat else "—"))
L += ["", "## Si `AUTRE` était traité à part (%d lignes de test sur les 13 vrais codes)" % len(NOT_AUTRE), ""]
for k in ("b_tfjs", "d_laya_finetuned", "e_laya_full29k"):
    if k in models:
        ex = models[k]["excluding_autre"]
        rc = ex["route_crossfit"]
        L.append("- %s : précision %s, F1 macro %.3f ; part `auto` à ≥ 90 %% (seuil placé sur une moitié, mesuré sur l'autre) : %s, précision sur cette part %s (seuils %s)." % (
            FR[k], pct(ex["accuracy"]), ex["macro_f1"], pct(rc["auto_share"]), pct(rc["auto_accuracy"]), rc["thresholds"]))
for k in ("d_laya_finetuned", "e_laya_full29k"):
    d = models.get(k)
    if d and d.get("selective"):
        s, t = d["selective"], d["train"]
        L += ["", "## Décision sélective, %s (règle du point d'inférence)" % FR[k], "",
              "- `route = auto` si confiance ≥ seuil placé sur les lignes de calibration (borne basse de Wilson ≥ %s) ; seuil = %s." % (s["target_precision"], s["band_threshold"]),
              "- Part `auto` : %s ; précision sur cette part : %s." % (pct(s["auto_share"]), pct(s["auto_accuracy"])),
              "- Abstention (seuil de laya `fit_abstention_thresholds`, erreur cible 10 %%, seuil %s) : %s." % (s["abstain_threshold_laya"], pct(s["abstain_rate"])),
              "- Ensemble conforme à alpha = 0,10 : couverture %s, taille moyenne %s." % (pct(s["conformal_coverage"]), s["mean_set_size"]),
              "- Entraînement : %s lignes fit, %s époque(s) ; entraînement seul %s s, job Modal bout en bout %s s sur %s ≈ %s $ (L4 ≈ %.2f $/h, approximatif)." % (
                  t["examples_fit"], t["epochs"], t["train_seconds"], t["modal_job_seconds"], t["gpu"], t["cost_usd_approx"], L4_USD_PER_HOUR)]
cmp_models = [k for k in models if k != "a_majority"]
L += ["", "## Courbe couverture → précision (on garde les prédictions les plus sûres)", "",
      "| Couverture | " + " | ".join(FR[k].split(" ")[0] for k in cmp_models) + " |", "|---|" + "---|" * len(cmp_models)]
for i, cov in enumerate((0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0)):
    L.append("| %d %% | " % (cov * 100) + " | ".join(pct(models[k]["coverage_accuracy"][i]["accuracy"]) for k in cmp_models) + " |")
if curve:
    L += ["", "## Courbe d'apprentissage (Laya fine-tuné, même test)", "", "| Lignes fit | Époques | Précision | F1 macro | Entraînement seul | Job Modal |", "|---|---|---|---|---|---|"]
    for c in curve:
        L.append("| %s | %s | %s | %.3f | %s s | %s s |" % (c["n_fit"], c["epochs"], pct(c["accuracy"]), c["macro_f1"], c["train_seconds"], c["modal_job_seconds"]))
if temporal:
    L += ["", "## Test temporel (fit 2024-2025 : %s lignes ; test : %d lignes 2026 du jeu fixe)" % (temporal["n_fit_2024_2025"], temporal["test_rows_2026"]), ""]
    for k, lab in (("laya_trained_2024_2025", "Laya entraîné sur 2024-2025"), ("laya_trained_all", "Laya entraîné sur tout (d)"),
                   ("tfjs_trained_all_same_rows", "TF.js entraîné sur tout (pas un vrai test temporel pour lui)")):
        if k in temporal:
            L.append("- %s : précision %s, F1 macro %.3f" % (lab, pct(temporal[k]["accuracy"]), temporal[k]["macro_f1"]))
if rob:
    L += ["", "## Robustesse (bench/robustness_cases.jsonl, %d cas écrits à la main)" % len(next(iter(rob.values()))["cases"]), "",
          "| Modèle | Fautes de frappe | Abréviations | Hors périmètre |", "|---|---|---|---|"]
    for run, r in rob.items():
        h = r["hors_perimetre"]
        L.append("| %s | %d/%d | %d/%d | %s |" % ("Laya fine-tuné (d)" if run == "classic" else "TF.js", r["typo"]["correct"], r["typo"]["n"],
                 r["abreviation"]["correct"], r["abreviation"]["n"],
                 "%s/%d routés `review` (codes prédits : %s)" % (h["routed_review"], h["n"], ", ".join(h["predicted"])) if h["routed_review"] is not None
                 else "pas de `route` (codes prédits : %s)" % ", ".join(h["predicted"])))
if "d_laya_finetuned" in models:
    ks = [k for k in ("b_tfjs", "d_laya_finetuned", "e_laya_full29k") if k in models]
    L += ["", "## Rappel par code", "", "| Code | Effectif | " + " | ".join(FR[k].split(" ")[0] for k in ks) + " |", "|---|---|" + "---|" * len(ks)]
    for l in LABELS:
        L.append("| %s | %d | " % (l, models["d_laya_finetuned"]["per_code"][l]["support"]) + " | ".join(pct(models[k]["per_code"][l]["recall"]) for k in ks) + " |")
if lyon:
    L += ["", "## Lyon (aucune étiquette : statistiques descriptives seulement)", "",
          "- %d bons avec « Panne signalée » ; `auto` %s, `review` %s, abstention %s." % (lyon["n"], pct(lyon["route_auto"]), pct(lyon["route_review"]), pct(lyon["abstain_rate"]))]
L += ["", "Versions : %s. Graine 0." % json.dumps(results["versions"])]
open(os.path.join(HERE, "RESULTS.md"), "w").write("\n".join(L) + "\n")
print("\n".join(L))

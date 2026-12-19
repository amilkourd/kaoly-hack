"""Construit les fichiers JSONL de Laya à partir des données RÉELLES du cas.

- IDF : packages/ml/data/dataset.json (construit par ml-data). Le jeu de test est EXACTEMENT
  le `split == "test"` de ce fichier (le même que le réseau TensorFlow.js).
  Les exemples `train` sont coupés en `fit` (~85 %) et `cal` (~15 %, hash md5 de l'id) :
  `cal` ne sert qu'à calibrer (température / conformal / bande de routage), jamais au fit.
- Lyon : data/interventions/interventions_lyon.csv (`;`, BOM utf-8-sig, pas de code panne).

Sortie : services/laya/out/data/{fit,cal,test,lyon}.jsonl + questions.json
Usage : python3 services/laya/prepare_data.py
"""
import csv, hashlib, json, os, re

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(os.path.dirname(__file__), "out", "data")

FAMILLE = {"FROID": "froid / réfrigération", "CHAUD": "cuisson / chauffe", "EAU": "eau",
           "ELEC": "électrique", "GLACE": "machine à glace", "MECA": "mécanique", "AUTRE": "autre"}


def questions(labels):
    crit = {}
    for lab in labels:
        fam = lab.split("-")[0]
        crit[lab] = "code de panne %s (famille %s)" % (lab, FAMILLE.get(fam, fam.lower()))
    return {"code_panne": {
        "type": "choice",
        "instructions": "Quel code de panne le technicien constatera-t-il sur place, d'après `symptome` et l'équipement ?",
        "criteria": crit}}


def state_idf(it):
    s = {"symptome": it["symptom"], "equipement": it["equipmentType"].replace("_", " "),
         "interventions_anterieures": it["priorHistory"], "saison": it["season"]}
    if it.get("equipmentAgeYears") is not None:
        s["age_equipement_ans"] = it["equipmentAgeYears"]
    return s


def season_of_month(m):
    return {12: "hiver", 1: "hiver", 2: "hiver", 3: "printemps", 4: "printemps", 5: "printemps",
            6: "ete", 7: "ete", 8: "ete"}.get(m, "automne")


def month_of(date):
    date = (date or "").strip()
    m = re.match(r"(\d{4})-(\d{2})-(\d{2})", date)
    if m:
        return int(m.group(2))
    m = re.match(r"(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})", date)
    if m:
        return int(m.group(2))
    return None


def main():
    os.makedirs(OUT, exist_ok=True)
    ds = json.load(open(os.path.join(ROOT, "packages/ml/data/dataset.json"), encoding="utf-8"))
    qs = questions(ds["labels"])
    json.dump(qs, open(os.path.join(OUT, "questions.json"), "w"), ensure_ascii=False, indent=1)
    files = {k: open(os.path.join(OUT, k + ".jsonl"), "w", encoding="utf-8") for k in ("fit", "cal", "test")}
    n = {k: 0 for k in files}
    for it in ds["items"]:
        if it["split"] == "test":
            k = "test"
        else:
            k = "cal" if int(hashlib.md5(it["id"].encode()).hexdigest(), 16) % 100 < 15 else "fit"
        row = {"id": it["id"], "state": state_idf(it), "expected": {"code_panne": it["label"]}}
        files[k].write(json.dumps(row, ensure_ascii=False) + "\n")
        n[k] += 1
    for f in files.values():
        f.close()

    lyon_path = os.path.join(ROOT, "data/interventions/interventions_lyon.csv")
    nl = 0
    with open(lyon_path, encoding="utf-8-sig", newline="") as f, \
            open(os.path.join(OUT, "lyon.jsonl"), "w", encoding="utf-8") as out:
        for rec in csv.DictReader(f, delimiter=";"):
            symptom = (rec.get("Panne signalée") or "").strip()
            if not symptom:
                continue
            s = {"symptome": symptom, "equipement": (rec.get("Matériel") or "inconnu").strip() or "inconnu"}
            mo = month_of(rec.get("Date demande"))
            if mo:
                s["saison"] = season_of_month(mo)
            out.write(json.dumps({"id": rec.get("N° bon"), "state": s, "type": rec.get("Type"),
                                  "prio": rec.get("Prio")}, ensure_ascii=False) + "\n")
            nl += 1
    print(json.dumps(dict(n, lyon=nl, labels=len(ds["labels"]))))


if __name__ == "__main__":
    main()

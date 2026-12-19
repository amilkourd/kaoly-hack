"""Décisions typées du bureau, à partir de data/interventions/interventions_idf.csv (dépannages).

- prio  : choice P1/P2/P3 — la priorité que le bureau donne à la demande (symptôme + équipement + canal).
- piece : noul — « une pièce sera-t-elle à commander ? » (resultat == piece_a_commander).
Découpage fixe par hash md5 de l'intervention_id : 20 % test, 12 % cal, reste fit (échantillon de
4 000 en fit, 600 en cal, 1 500 en test, pour tenir dans le temps du hackathon).
Usage : python3 services/laya/prepare_office.py
"""
import csv, hashlib, json, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(os.path.dirname(__file__), "out", "data")
CAP = {"fit": 4000, "cal": 600, "test": 1500}

QS = {
    "prio": {"priorite": {"type": "choice",
                          "instructions": "Quelle priorité le bureau donne-t-il à cette demande de dépannage ?",
                          "criteria": {"P1": "urgence, intervention le jour même",
                                       "P2": "prioritaire, sous 24 à 48 h",
                                       "P3": "normal, à planifier"}}},
    "piece": {"piece": {"type": "noul",
                        "instructions": "Le technicien devra-t-il commander une pièce pour réparer ?"}},
}


def main():
    eq = {}
    with open(os.path.join(ROOT, "data/parc/parc_equipements.csv"), encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            eq[r.get("equipement_id")] = r
    rows = list(csv.DictReader(open(os.path.join(ROOT, "data/interventions/interventions_idf.csv"), encoding="utf-8-sig")))
    rows = [r for r in rows if r["type"] == "depannage" and r["symptome_client"].strip()]
    rows.sort(key=lambda r: hashlib.md5(r["intervention_id"].encode()).hexdigest())
    out = {k: {s: [] for s in CAP} for k in QS}
    for r in rows:
        h = int(hashlib.md5(r["intervention_id"].encode()).hexdigest(), 16) % 100
        split = "test" if h < 20 else "cal" if h < 32 else "fit"
        e = eq.get(r["equipement_id"], {})
        st = {"symptome": r["symptome_client"].strip(), "canal": r["canal"],
              "equipement": (e.get("type_equipement") or e.get("type") or "inconnu").replace("_", " "),
              "sous_contrat": bool(r["contrat_id"])}
        if len(out["prio"][split]) < CAP[split] and r["priorite"]:
            out["prio"][split].append({"id": r["intervention_id"], "state": st, "expected": {"priorite": r["priorite"]}})
        if len(out["piece"][split]) < CAP[split] and r["statut"] == "terminee" and r["resultat"]:
            out["piece"][split].append({"id": r["intervention_id"], "state": st,
                                        "expected": {"piece": r["resultat"] == "piece_a_commander"}})
    for k in QS:
        d = os.path.join(OUT, k)
        os.makedirs(d, exist_ok=True)
        json.dump(QS[k], open(os.path.join(d, "questions.json"), "w"), ensure_ascii=False)
        for s, rs in out[k].items():
            with open(os.path.join(d, s + ".jsonl"), "w", encoding="utf-8") as f:
                for x in rs:
                    f.write(json.dumps(x, ensure_ascii=False) + "\n")
        print(k, {s: len(v) for s, v in out[k].items()})


if __name__ == "__main__":
    main()

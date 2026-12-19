"""Récupère le JSON imprimé par une fonction Modal (`RESULTS_JSON {...}`), recollé si le log l'a coupé."""
import json, sys


def extract(path):
    lines = open(path, encoding="utf-8", errors="replace").read().split("\n")
    for i, l in enumerate(lines):
        if l.startswith("RESULTS_JSON "):
            buf = l[len("RESULTS_JSON "):]
            j = i + 1
            while True:
                try:
                    return json.loads(buf)
                except json.JSONDecodeError:
                    if j >= len(lines):
                        raise
                    buf += lines[j]
                    j += 1
    raise SystemExit("pas de RESULTS_JSON dans " + path)


if __name__ == "__main__":
    json.dump(extract(sys.argv[1]), open(sys.argv[2], "w"), ensure_ascii=False)

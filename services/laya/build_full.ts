/**
 * Jeu « complet » : TOUTES les interventions IDF étiquetées, avec exactement le même featurisation
 * et anonymisation que ml-data (buildDataset de packages/ml), test fixe identique (hash fnv1a < 4 %),
 * le reste (trainPct = 96) en entraînement. Vérifie par identifiant qu'aucune ligne du test fixe ne fuit.
 * Sortie : services/laya/out/data/full/{fit,cal,test}.jsonl + questions.json
 * Usage : npx -y tsx services/laya/build_full.ts
 */
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { buildDataset } from "../../packages/ml/build-dataset";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../..");
const ref = JSON.parse(readFileSync(join(root, "packages/ml/data/dataset.json"), "utf8"));
// Les données source ont 8 identifiants en double dans le test (1 163 lignes, 1 155 ids) : on compare la liste ordonnée.
const refTestIds: string[] = ref.items.filter((i: any) => i.split === "test").map((i: any) => i.id);
const refTest = new Set<string>(refTestIds);
const ds = buildDataset({ dataDir: join(root, "data"), testPct: 4, trainPct: 96 });
const test = ds.items.filter((i) => i.split === "test");
const train = ds.items.filter((i) => i.split === "train");
const leak = train.filter((i) => refTest.has(i.id)).length;
const sameTest = JSON.stringify(test.map((i) => i.id)) === JSON.stringify(refTestIds) &&
  test.every((i, k) => i.symptom === ref.items.filter((x: any) => x.split === "test")[k].symptom);
if (leak !== 0 || !sameTest) throw new Error(`fuite=${leak} testIdentique=${sameTest}`);

const out = join(here, "out/data/full");
mkdirSync(out, { recursive: true });
copyFileSync(join(here, "out/data/questions.json"), join(out, "questions.json"));
const state = (it: any) => {
  const s: any = { symptome: it.symptom, equipement: it.equipmentType.replace(/_/g, " "),
    interventions_anterieures: it.priorHistory, saison: it.season };
  if (it.equipmentAgeYears !== null) s.age_equipement_ans = it.equipmentAgeYears;
  return s;
};
const md5pct = (id: string) => parseInt(createHash("md5").update(id).digest("hex").slice(-8), 16) % 100;
const rows: Record<string, string[]> = { fit: [], cal: [], test: [] };
for (const it of test) rows.test.push(JSON.stringify({ id: it.id, state: state(it), expected: { code_panne: it.label } }));
for (const it of train) {
  // cal : ~3 % des lignes d'entraînement (≈ 850), jamais vues au fit
  rows[md5pct(it.id) < 3 ? "cal" : "fit"].push(JSON.stringify({ id: it.id, state: state(it), expected: { code_panne: it.label } }));
}
for (const [k, v] of Object.entries(rows)) writeFileSync(join(out, k + ".jsonl"), v.join("\n") + "\n");
console.log(JSON.stringify({ fit: rows.fit.length, cal: rows.cal.length, test: rows.test.length, leakedTestIds: leak, testIdenticalToReference: sameTest }));

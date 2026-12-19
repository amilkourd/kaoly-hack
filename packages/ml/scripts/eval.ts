/**
 * Évals ML réelles (résultats copiés dans docs/EVALS.md) :
 *  1. Ré-entraînement : v1 = interventions 2024-2025 seulement, v2 = tout le jeu d'entraînement (+ 2026).
 *     Même jeu de test fixe pour les deux.
 *  2. Déterminisme : 2 entraînements identiques → poids identiques ; même entrée → même sortie.
 *  3. Lyon : le modèle IDF appliqué aux « Panne signalée » de Lyon (prédiction seulement, pas d'étiquette).
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { trainFull } from "../train";
import { predictWith } from "../predict";
import { parseCsv } from "../build-dataset";
import { anonymize } from "../anonymize";
import { seasonOf } from "../features";
import type { Dataset } from "../types";

const here = dirname(fileURLToPath(import.meta.url));
const ds: Dataset = JSON.parse(readFileSync(join(here, "../data/dataset.json"), "utf8"));
const EPOCHS = 20;

const v1ds: Dataset = { ...ds, items: ds.items.filter((i) => i.split === "test" || !i.id.includes("-2026-")) };
const v1 = await trainFull(v1ds, { epochs: EPOCHS });
const v2 = await trainFull(ds, { epochs: EPOCHS });
const v2b = await trainFull(ds, { epochs: EPOCHS });
console.log(`RETRAIN v1 train=${v1.run.trainSize} acc=${(v1.run.testAccuracy * 100).toFixed(1)}% | v2 train=${v2.run.trainSize} acc=${(v2.run.testAccuracy * 100).toFixed(1)}% | test=${v2.run.testSize} | baseline=${(v2.run.baselineAccuracy * 100).toFixed(1)}%`);
const same = JSON.stringify(v2.model.layers) === JSON.stringify(v2b.model.layers);
const inp = { symptom: "la vitrine givre de partout", equipmentType: "vitrine_refrigeree" };
const p1 = predictWith(v2.model, inp), p2 = predictWith(v2.model, inp);
console.log(`DETERMINISM weightsIdentical=${same} samePrediction=${JSON.stringify(p1) === JSON.stringify(p2)} (${p1.label} ${p1.confidence.toFixed(4)})`);

// Lyon
const lyon = parseCsv(readFileSync(join(here, "../../../data/interventions/interventions_lyon.csv"), "utf8"), ";");
const dep = lyon.filter((r) => r.Type === "DEP" && r["Panne signalée"]);
const parseFr = (s: string) => { const m = s.match(/(\d{2})\/(\d{2})\/(\d{2,4})/); return m ? new Date(+(m[3].length === 2 ? "20" + m[3] : m[3]), +m[2] - 1, +m[1]) : new Date(); };
const preds = dep.map((r) => predictWith(v2.model, { symptom: anonymize(r["Panne signalée"]).text, equipmentType: "inconnu", season: seasonOf(parseFr(r["Date demande"])) }));
const med = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const testItems = ds.items.filter((i) => i.split === "test");
const idfConf = testItems.map((i) => predictWith(v2.model, { ...i, equipmentType: "inconnu" }).confidence);
const idfAccNoEq = testItems.filter((i) => predictWith(v2.model, { ...i, equipmentType: "inconnu" }).label === i.label).length / testItems.length;
const dist: Record<string, number> = {};
for (const p of preds) dist[p.label] = (dist[p.label] ?? 0) + 1;
console.log(`LYON dep=${dep.length} medianConf=${med(preds.map((p) => p.confidence)).toFixed(3)} conf>=0.8: ${(preds.filter((p) => p.confidence >= 0.8).length / preds.length * 100).toFixed(1)}%`);
console.log(`IDF test sans type d'équipement : acc=${(idfAccNoEq * 100).toFixed(1)}% medianConf=${med(idfConf).toFixed(3)}`);
console.log("LYON distribution", dist);
// Vocabulaire : part des mots des symptômes Lyon connus du modèle
const vocab = new Set(v2.model.meta.vocab);
const { tokenize } = await import("../features");
const toks = dep.flatMap((r) => tokenize(r["Panne signalée"]));
console.log(`LYON tokens in vocab: ${(toks.filter((t) => vocab.has(t)).length / toks.length * 100).toFixed(1)}%`);
const idfToks = testItems.flatMap((i) => tokenize(i.symptom));
console.log(`IDF test tokens in vocab: ${(idfToks.filter((t) => vocab.has(t)).length / idfToks.length * 100).toFixed(1)}%`);

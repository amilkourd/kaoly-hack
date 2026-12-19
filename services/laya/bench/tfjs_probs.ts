/**
 * Rejoue le réseau TensorFlow.js exporté (packages/ml/model/model.json, 157→32→16→14) sur le jeu
 * de test FIXE de packages/ml/data/dataset.json, avec la passe avant de packages/ml/predict.ts.
 * Sortie : services/laya/out/bench/probs_tfjs.json (probabilités + latence).
 * Usage : node services/laya/bench/tfjs_probs.ts   (Node ≥ 22.18, types effacés nativement)
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { featurize } from "../../../packages/ml/features.ts";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../../..");
const model = JSON.parse(readFileSync(join(root, "packages/ml/model/model.json"), "utf8"));
const ds = JSON.parse(readFileSync(join(root, "packages/ml/data/dataset.json"), "utf8"));

function forward(input: any): number[] {
  // Même passe avant que packages/ml/predict.ts (predictWith), probabilités complètes en sortie.
  let a = featurize(input, model.meta);
  for (const layer of model.layers) {
    const out = layer.bias.slice();
    for (let i = 0; i < a.length; i++) {
      const ai = a[i];
      if (ai === 0) continue;
      const row = layer.kernel[i];
      for (let j = 0; j < out.length; j++) out[j] += ai * row[j];
    }
    if (layer.activation === "relu") a = out.map((v: number) => (v > 0 ? v : 0));
    else {
      const m = Math.max(...out);
      const e = out.map((v: number) => Math.exp(v - m));
      const s = e.reduce((x: number, y: number) => x + y, 0);
      a = e.map((v: number) => v / s);
    }
  }
  return a;
}

const test = ds.items.filter((i: any) => i.split === "test");
const probs = test.map((i: any) => forward(i).map((p: number) => Math.round(p * 1e5) / 1e5));
const lat: number[] = [];
for (const i of test.slice(0, 200)) {
  const t0 = performance.now();
  forward(i);
  lat.push(performance.now() - t0);
}
lat.sort((x, y) => x - y);
mkdirSync(join(here, "../out/bench"), { recursive: true });
writeFileSync(join(here, "../out/bench/probs_tfjs.json"), JSON.stringify({
  run: "tfjs", source: "packages/ml/model/model.json " + model.run.id, labels: model.labels,
  test_ids: test.map((i: any) => i.id), test_probs: probs,
  latency_ms: { n: lat.length, median: lat[Math.floor(lat.length / 2)], p95: lat[Math.floor(lat.length * 0.95)], device: "Node " + process.version + " CPU (Mac), batch 1" },
}));
// Robustesse : mêmes cas écrits à la main que pour Laya.
const cases = readFileSync(join(here, "robustness_cases.jsonl"), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
writeFileSync(join(here, "../out/bench/cases_tfjs.json"), JSON.stringify({
  run: "tfjs", cases: cases.map((c: any) => {
    const p = forward({ symptom: c.symptom, equipmentType: c.equipmentType, priorHistory: 0 });
    const k = p.indexOf(Math.max(...p));
    return { ...c, label: model.labels[k], confidence: Math.round(p[k] * 1e4) / 1e4 };
  }),
}));
const acc = test.filter((i: any, k: number) => model.labels[probs[k].indexOf(Math.max(...probs[k]))] === i.label).length / test.length;
console.log(`tfjs replay: n=${test.length} acc=${(acc * 100).toFixed(2)}% (model.json dit ${(model.run.testAccuracy * 100).toFixed(2)}%)`);

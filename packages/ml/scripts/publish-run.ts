/**
 * Entraîne (mêmes fonctions que le Labo) puis enregistre le run via l'API déployée :
 *   API=https://<preview>.vercel.app npx tsx packages/ml/scripts/publish-run.ts [--v1]
 * --v1 : entraîne seulement sur les interventions 2024-2025 (version avant ré-entraînement).
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { trainFull } from "../train";
import type { Dataset } from "../types";

const here = dirname(fileURLToPath(import.meta.url));
const api = process.env.API;
if (!api) throw new Error("API=<url> requis");
const v1 = process.argv.includes("--v1");
let ds: Dataset = JSON.parse(readFileSync(join(here, "../data/dataset.json"), "utf8"));
if (v1) ds = { ...ds, items: ds.items.filter((i) => i.split === "test" || !i.id.includes("-2026-")) };
const { model } = await trainFull(ds, { epochs: 20 });
console.log(`entraîné : train=${model.run.trainSize} précision locale=${(model.run.testAccuracy * 100).toFixed(1)}%`);
const r = await fetch(`${api}/api/predict/runs`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ model, params: { source: v1 ? "script-v1-2024-2025" : "script-v2-2024-2026" }, clientMetrics: { testAccuracy: model.run.testAccuracy } }),
});
console.log(r.status, JSON.stringify(await r.json()).slice(0, 400));

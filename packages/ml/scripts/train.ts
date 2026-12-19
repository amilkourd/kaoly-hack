/** Entraîne sur data/dataset.json et écrit model/model.json (modèle embarqué par /api/predict). */
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { trainFull } from "../train";
import { predictWith } from "../predict";
import type { Dataset } from "../types";

const here = dirname(fileURLToPath(import.meta.url));
const ds: Dataset = JSON.parse(readFileSync(join(here, "../data/dataset.json"), "utf8"));
const epochs = Number(process.env.EPOCHS ?? 20);
const t0 = Date.now();
const { run, model } = await trainFull(ds, {
  epochs,
  onEvent: (e) =>
    console.log(`epoch ${e.epoch}/${e.totalEpochs} loss=${e.loss.toFixed(4)} acc=${e.accuracy.toFixed(4)} val=${e.valAccuracy?.toFixed(4)} layers=${e.layers.map((l) => l.size).join("-")}`),
});
console.log(`train ${((Date.now() - t0) / 1000).toFixed(1)}s`, run);
// Contrôle : la passe avant JS pur redonne la même précision que TF.js
const test = ds.items.filter((i) => i.split === "test");
const ok = test.filter((i) => predictWith(model, i).label === i.label).length;
console.log(`predictWith test accuracy = ${(ok / test.length).toFixed(4)} (tfjs: ${run.testAccuracy.toFixed(4)})`);
const round = (x: number) => Math.round(x * 1e5) / 1e5;
model.layers.forEach((l) => { l.kernel = l.kernel.map((r) => r.map(round)); l.bias = l.bias.map(round); });
writeFileSync(join(here, "../model/model.json"), JSON.stringify(model));

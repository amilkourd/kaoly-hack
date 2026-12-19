import { writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDataset } from "../build-dataset";

const here = dirname(fileURLToPath(import.meta.url));
const ds = buildDataset({ dataDir: join(here, "../../../data") });
const out = join(here, "../data/dataset.json");
writeFileSync(out, JSON.stringify(ds));
// Jeu de test fixe seul (embarqué côté serveur pour recalculer la précision des runs)
writeFileSync(join(here, "../data/testset.json"), JSON.stringify({ labels: ds.labels, items: ds.items.filter((i) => i.split === "test") }));
const n = (s: string) => ds.items.filter((i) => i.split === s).length;
console.log(`dataset: ${ds.items.length} items (train ${n("train")}, test ${n("test")}), ${ds.labels.length} classes, demo=${ds.demo}`);
const c: Record<string, number> = {};
for (const i of ds.items) c[i.label] = (c[i.label] ?? 0) + 1;
console.log(c);

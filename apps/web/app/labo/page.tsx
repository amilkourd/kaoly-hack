import { readFileSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { LaboClient, type Benchmark } from "./LaboClient";

export const metadata: Metadata = { title: "AI lab · Frost" };

/**
 * Model benchmark (services/laya/bench/results.json, produced offline by services/laya/bench/run.sh).
 * Read at build time, keys read tolerantly; the section is shown only when the file exists and holds models.
 */
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

function readBenchmark(): Benchmark | null {
  const candidates = [
    path.join(process.cwd(), "services/laya/bench/results.json"),
    path.join(process.cwd(), "../../services/laya/bench/results.json"),
  ];
  for (const f of candidates) {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(f, "utf8"));
    } catch {
      continue; // absent or unreadable: no benchmark section
    }
    if (!isObj(raw)) continue;
    const models = isObj(raw.models) ? Object.entries(raw.models) : Array.isArray(raw.models) ? raw.models.map((m, k) => [String(k), m] as const) : [];
    const rows = models
      .filter((e): e is readonly [string, Obj] => isObj(e[1]))
      .map(([key, m]) => {
        const lat = isObj(m.latency_ms) ? m.latency_ms : null;
        const sel = isObj(m.selective) ? m.selective : null;
        return {
          key,
          model: typeof m.name === "string" ? m.name : key,
          testCases: num(m.n),
          accuracy: num(m.accuracy),
          macroF1: num(m.macro_f1),
          calibrationError: num(m.ece_10bins),
          latencyMs: lat ? num(lat.median) : num(m.latency_ms),
          device: lat && typeof lat.device === "string" ? lat.device : null,
          autoShare: sel ? num(sel.auto_share) : null,
        };
      });
    if (rows.length === 0) continue;
    const testSet = isObj(raw.testSet) ? raw.testSet : null;
    const lyon = isObj(raw.lyon) ? raw.lyon : null;
    return {
      rows,
      generatedAt: typeof raw.generatedAt === "string" ? raw.generatedAt : null,
      testSetSize: testSet ? num(testSet.n) : null,
      lyonAutoShare: lyon ? num(lyon.route_auto) : null,
      lyonCases: lyon ? num(lyon.n) : null,
    };
  }
  return null;
}

export default function LaboPage() {
  return <LaboClient benchmark={readBenchmark()} />;
}

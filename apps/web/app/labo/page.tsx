import { readFileSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { LaboClient, type Benchmark } from "./LaboClient";

export const metadata: Metadata = { title: "AI lab · Frost" };

/**
 * Model benchmark (services/laya/bench/results.json, produced by ml-laya).
 * Read at build time; the section is shown only when the file exists and holds rows.
 */
function readBenchmark(): Benchmark | null {
  const candidates = [
    path.join(process.cwd(), "services/laya/bench/results.json"),
    path.join(process.cwd(), "../../services/laya/bench/results.json"),
  ];
  for (const f of candidates) {
    try {
      const raw = JSON.parse(readFileSync(f, "utf8")) as unknown;
      const obj = raw as Record<string, unknown>;
      const rows = Array.isArray(raw) ? raw : Array.isArray(obj?.results) ? obj.results : Array.isArray(obj?.models) ? obj.models : null;
      if (!rows || rows.length === 0) continue;
      const clean = (rows as unknown[]).filter((r): r is Record<string, string | number | boolean | null> => !!r && typeof r === "object" && !Array.isArray(r));
      if (clean.length === 0) continue;
      return { rows: clean, note: typeof obj?.note === "string" ? obj.note : typeof obj?.description === "string" ? obj.description : null };
    } catch {
      // file absent or unreadable: no benchmark section
    }
  }
  return null;
}

export default function LaboPage() {
  return <LaboClient benchmark={readBenchmark()} />;
}

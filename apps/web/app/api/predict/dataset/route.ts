import { NextResponse } from "next/server";
import type { Dataset } from "@kaoly/ml";
import { loadCollectedItems } from "@kaoly/ml/store";
import fixed from "@kaoly/ml/data/dataset.json";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const parisDay = (d: Date) => d.toLocaleDateString("fr-CA", { timeZone: "Europe/Paris" });

/**
 * GET : dataset du Labo = échantillon fixe réel (IDF, 4 078 train / 1 163 test)
 *       + chaque vraie panne collectée dans l'app (dataset_items), ajoutée au train. Le test reste fixe.
 */
export async function GET() {
  const base = fixed as unknown as Dataset;
  let collected: Dataset["items"] = [];
  let error: string | undefined;
  try {
    collected = await loadCollectedItems();
  } catch (e) {
    error = (e as Error).message;
  }
  const today = parisDay(new Date());
  const labels = [...base.labels];
  for (const i of collected) if (!labels.includes(i.label)) labels.push(i.label);
  const body: Dataset & { collectedError?: string } = {
    ...base,
    items: [...base.items, ...collected],
    labels,
    collected: {
      total: collected.length,
      today: collected.filter((i) => i.collectedAt && parisDay(new Date(i.collectedAt)) === today).length,
      since: collected[0]?.collectedAt ?? null,
    },
    ...(error ? { collectedError: error } : {}),
  };
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}

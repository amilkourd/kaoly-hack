import { NextResponse } from "next/server";
import type { Dataset } from "@kaoly/ml";
import { loadCollectedRows, splitCollected } from "@kaoly/ml/store";
import fixed from "@kaoly/ml/data/dataset.json";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET : dataset du Labo = échantillon fixe réel (IDF, 4 078 train / 1 163 test)
 *       + vraies pannes collectées dans l'app (dataset_items, hors tests).
 *  - items  : seules les lignes AVEC symptôme rejoignent le train (le test reste fixe) ;
 *  - collected : toutes les lignes collectées, détail withSymptom / contextOnly.
 */
export async function GET() {
  const base = fixed as unknown as Dataset;
  let split: ReturnType<typeof splitCollected> = splitCollected([]);
  let error: string | undefined;
  try {
    split = splitCollected(await loadCollectedRows());
  } catch (e) {
    error = (e as Error).message;
  }
  const labels = [...base.labels];
  for (const i of split.items) if (!labels.includes(i.label)) labels.push(i.label);
  const body: Dataset & { collectedError?: string } = {
    ...base,
    items: [...base.items, ...split.items],
    labels,
    collected: split.counts,
    ...(error ? { collectedError: error } : {}),
  };
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}

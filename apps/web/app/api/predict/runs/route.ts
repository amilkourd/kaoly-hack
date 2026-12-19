import { NextResponse } from "next/server";
import { listRuns, saveRun } from "@kaoly/ml/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

/** GET : historique des entraînements (model_runs, modèle diagnostic). */
export async function GET() {
  try {
    return NextResponse.json({ runs: await listRuns() });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

/**
 * POST { model: ExportedModel, params?, clientMetrics? }
 * → poids dans Storage models/diagnostic/<id>.json + ligne model_runs.
 * La précision enregistrée est RECALCULÉE ici sur le jeu de test fixe (1 163 interventions réelles).
 */
export async function POST(req: Request) {
  let body: { model?: unknown; params?: Record<string, unknown>; clientMetrics?: Record<string, unknown> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400 });
  }
  try {
    const out = await saveRun({ model: body.model, params: body.params, clientMetrics: body.clientMetrics });
    return NextResponse.json(out, { status: 201 });
  } catch (e) {
    const msg = (e as Error).message ?? String(e);
    const bad = /mal formé|invalide|attendu|non fini|≠/.test(msg);
    return NextResponse.json({ error: msg }, { status: bad ? 400 : 500 });
  }
}

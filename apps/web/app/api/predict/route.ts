import { NextResponse } from "next/server";
import { anonymize, type PredictInput } from "@kaoly/ml";
import { predict, embeddedModel } from "@kaoly/ml/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type" };

/** GET : infos du modèle en service (précision réelle sur le jeu de test fixe). */
export async function GET() {
  const { run, labels } = embeddedModel;
  return NextResponse.json({ model: run, labels, usage: "POST { symptom, equipmentType?, equipmentAgeYears?, priorHistory?, season? }" }, { headers: CORS });
}

/** POST { symptom, ... } → { label, confidence, top, modelRunId } */
export async function POST(req: Request) {
  let body: Partial<PredictInput>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON invalide" }, { status: 400, headers: CORS });
  }
  if (!body.symptom || typeof body.symptom !== "string") {
    return NextResponse.json({ error: "champ 'symptom' requis" }, { status: 400, headers: CORS });
  }
  const input: PredictInput = { ...body, symptom: anonymize(body.symptom).text } as PredictInput;
  const p = await predict(input);
  return NextResponse.json(p, { headers: CORS });
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

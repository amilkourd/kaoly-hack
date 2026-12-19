import { NextResponse } from "next/server";
import { ask, type AskRequest } from "@kaoly/ml/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type" };
const ROLES = ["ceo", "bureau_paris", "bureau_lyon", "technicien", "kelvin"];

/** POST { question, role, site?, interventionId?, equipementId?, clientId? } → { known, answer, lang, sources[], coverage } */
export async function POST(req: Request) {
  let b: Partial<AskRequest>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400, headers: CORS });
  }
  if (!b.question || typeof b.question !== "string" || b.question.length > 1000) {
    return NextResponse.json({ error: "'question' required (≤ 1000 chars)" }, { status: 400, headers: CORS });
  }
  if (!b.role || !ROLES.includes(b.role)) {
    return NextResponse.json({ error: `'role' must be one of ${ROLES.join(", ")}` }, { status: 400, headers: CORS });
  }
  if (b.site && b.site !== "paris" && b.site !== "lyon") b.site = undefined;
  if (b.role === "kelvin" && !b.site) {
    return NextResponse.json({ error: "'site' (paris | lyon) required for role kelvin" }, { status: 400, headers: CORS });
  }
  try {
    return NextResponse.json(await ask(b as AskRequest), { headers: CORS });
  } catch (e) {
    console.error("[api/ask]", e);
    return NextResponse.json({ error: (e as Error).message }, { status: 500, headers: CORS });
  }
}

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

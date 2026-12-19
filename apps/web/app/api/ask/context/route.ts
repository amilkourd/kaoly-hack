import { NextResponse } from "next/server";
import { contextFor } from "@kaoly/ml/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CORS = { "Access-Control-Allow-Origin": "*" };

/** GET ?interventionId=… → { lastIntervention, summary, sources[] } */
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("interventionId");
  if (!id) return NextResponse.json({ error: "'interventionId' required" }, { status: 400, headers: CORS });
  try {
    return NextResponse.json(await contextFor(id), { headers: CORS });
  } catch (e) {
    console.error("[api/ask/context]", e);
    return NextResponse.json({ error: (e as Error).message }, { status: 500, headers: CORS });
  }
}

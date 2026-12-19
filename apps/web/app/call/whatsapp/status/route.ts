// Accusés de livraison du bac à sable Vonage (submitted / delivered / read / rejected) : journalisés, rien d'autre.
import { tokenOk } from "../_lib/vonage";

export async function POST(req: Request) {
  if (!tokenOk(new URL(req.url).searchParams.get("t"))) return new Response("forbidden", { status: 403 });
  const b = (await req.json().catch(() => ({}))) as { status?: string; message_uuid?: string; error?: unknown };
  console.log("[whatsapp] statut", b.status, b.message_uuid, b.error ? JSON.stringify(b.error).slice(0, 200) : "");
  return new Response("ok");
}

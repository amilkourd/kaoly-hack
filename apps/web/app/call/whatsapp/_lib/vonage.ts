// Vonage Messages API — bac à sable WhatsApp. Serveur uniquement.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const SANDBOX_URL = process.env.VONAGE_MESSAGES_URL ?? "https://messages-sandbox.nexmo.com/v1/messages";
export const SANDBOX_FROM = process.env.VONAGE_WHATSAPP_FROM ?? "14157386102";

const secret = () => {
  const s = process.env.VONAGE_API_SECRET;
  if (!s) throw new Error("VONAGE_API_SECRET manquant");
  return s;
};

/** Jeton du webhook, dérivé du secret Vonage (aucune variable en plus). À mettre en `?t=` dans l'URL du webhook. */
export const webhookToken = () => createHmac("sha256", secret()).update("frost-whatsapp-webhook").digest("hex").slice(0, 32);
export function tokenOk(t: string | null) {
  if (!t) return false;
  const a = Buffer.from(t);
  const b = Buffer.from(webhookToken());
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Le numéro de l'expéditeur n'est jamais stocké en clair (tables lisibles en démo) : empreinte stable. */
export const numeroHash = (msisdn: string) => "wa-" + createHash("sha256").update(secret() + ":" + msisdn).digest("hex").slice(0, 12);

export async function sendWhatsApp(to: string, text: string) {
  const key = process.env.VONAGE_API_KEY;
  if (!key) throw new Error("VONAGE_API_KEY manquant");
  const res = await fetch(SANDBOX_URL, {
    method: "POST",
    headers: {
      authorization: "Basic " + Buffer.from(`${key}:${secret()}`).toString("base64"),
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({ from: SANDBOX_FROM, to, channel: "whatsapp", message_type: "text", text: text.slice(0, 4000) }),
    signal: AbortSignal.timeout(10000),
  });
  const body = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, messageUuid: (body as { message_uuid?: string }).message_uuid ?? null, error: res.ok ? null : JSON.stringify(body).slice(0, 300) };
}

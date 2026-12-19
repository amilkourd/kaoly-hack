// Webhook entrant WhatsApp (bac à sable Vonage Messages) → Kelvin en texte → réponse par l'API du bac à sable.
// La conversation est une ligne `appels` (canal whatsapp) + des lignes `messages` (entrant / sortant).
// Sécurité : jeton `?t=` dérivé de VONAGE_API_SECRET ; numéro de l'expéditeur jamais stocké en clair.
// `&dry=1` (avec le jeton) : test sans envoi, réponse renvoyée dans la réponse HTTP, lignes marquées test.
import { after } from "next/server";
import { getServiceSupabase } from "@kaoly/shared";
import { type Conv, reply } from "../_lib/brain";
import { numeroHash, sendWhatsApp, tokenOk } from "../_lib/vonage";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Inbound = { channel?: string; message_uuid?: string; from?: string; to?: string; message_type?: string; text?: string; profile?: { name?: string } };

async function handle(b: Inbound, dry: boolean) {
  const db = getServiceSupabase();
  const from = String(b.from ?? "");
  const numero = numeroHash(from);
  const agent = dry ? "Kelvin test" : "Kelvin";

  // conversation ouverte (moins de 6 h) pour ce numéro, sinon nouvelle
  const since = new Date(Date.now() - 6 * 3600 * 1000).toISOString();
  let { data: appel } = await db.from("appels").select("id,client_id,intervention_id,meta,started_at").eq("canal", "whatsapp")
    .eq("numero", numero).is("ended_at", null).gte("started_at", since).order("started_at", { ascending: false }).limit(1).maybeSingle();
  if (!appel) {
    const ins = await db.from("appels").insert({ canal: "whatsapp", numero, meta: { source: "whatsapp_sandbox", agent }, ...(dry ? { est_test: true } : {}) } as never)
      .select("id,client_id,intervention_id,meta,started_at").single();
    if (ins.error) throw new Error(`appels: ${ins.error.message}`);
    appel = ins.data;
  }
  const meta = (appel!.meta ?? {}) as Record<string, any>;
  await db.from("messages").insert({ canal: "whatsapp", direction: "entrant", numero, texte: b.text ?? "", appel_id: appel!.id, client_id: appel!.client_id, intervention_id: appel!.intervention_id, meta: { message_uuid: b.message_uuid, dry }, ...(dry ? { est_test: true } : {}) } as never);

  const { data: hist } = await db.from("messages").select("direction,texte").eq("appel_id", appel!.id).order("created_at", { ascending: true }).limit(30);
  const history = (hist ?? []).map((m) => ({ role: m.direction === "entrant" ? ("user" as const) : ("assistant" as const), content: m.texte ?? "" }));
  const conv: Conv = { agent, appelId: appel!.id, clientId: appel!.client_id, site: meta.site ?? null, interventionId: appel!.intervention_id };

  let text: string;
  let tools: string[] = [];
  try {
    ({ text, tools } = await reply(history, conv));
  } catch (e) {
    console.error("[whatsapp] cerveau", e instanceof Error ? e.message : e);
    text = "Désolé, je rencontre un problème technique. Notre équipe va revenir vers vous. / Sorry, I hit a technical issue; our team will get back to you.";
  }
  if (!text) text = "…";

  const sent = dry ? null : await sendWhatsApp(from, text);
  if (sent && !sent.ok) console.error("[whatsapp] envoi", sent.status, sent.error);
  await db.from("messages").insert({ canal: "whatsapp", direction: "sortant", numero, texte: text, appel_id: appel!.id, client_id: conv.clientId, intervention_id: conv.interventionId, meta: { outils: tools, envoi: dry ? "dry_run" : sent?.ok ? "ok" : `echec ${sent?.status}`, message_uuid: sent?.messageUuid ?? null }, ...(dry ? { est_test: true } : {}) } as never);

  const transcript = [...history.map((h) => `${h.role === "user" ? "Client" : "Kelvin"} : ${h.content}`), `Kelvin : ${text}`].join("\n");
  await db.from("appels").update({ transcript, client_id: conv.clientId, intervention_id: conv.interventionId, meta: { ...meta, site: conv.site, agent } } as never).eq("id", appel!.id);
  return { appel_id: appel!.id, reply: text, tools, intervention_id: conv.interventionId, envoi: dry ? "dry_run" : sent?.ok ? "ok" : `echec ${sent?.status}` };
}

export async function POST(req: Request) {
  const url = new URL(req.url);
  if (!tokenOk(url.searchParams.get("t"))) return new Response("forbidden", { status: 403 });
  const b = (await req.json().catch(() => ({}))) as Inbound;
  if (b.channel !== "whatsapp" || !b.from) return new Response("ignored");
  if (b.message_type !== "text" || !b.text?.trim()) {
    after(() => sendWhatsApp(String(b.from), "Je ne lis que les messages texte pour l'instant. / I can only read text messages for now.").then(() => undefined));
    return new Response("ok");
  }
  const dry = url.searchParams.get("dry") === "1";
  if (dry) return Response.json(await handle(b, true));

  // dédoublonnage des renvois de Vonage
  if (b.message_uuid) {
    const { data } = await getServiceSupabase().from("messages").select("id").eq("meta->>message_uuid", b.message_uuid).limit(1);
    if (data?.length) return new Response("duplicate");
  }
  after(() => handle(b, false).then(() => undefined).catch((e) => console.error("[whatsapp]", e instanceof Error ? e.message : e)));
  return new Response("ok");
}

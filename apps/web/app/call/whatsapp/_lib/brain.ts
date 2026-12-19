// Kelvin en texte (WhatsApp) : même prompt métier, mêmes RPC que l'agent vocal (services/voice-agent),
// LLM via Vercel AI Gateway (compatible OpenAI). Serveur uniquement.
import { getServiceSupabase, CODES_PANNE } from "@kaoly/shared";

const GATEWAY = process.env.AI_GATEWAY_BASE_URL ?? "https://ai-gateway.vercel.sh/v1";
const MODEL = process.env.WHATSAPP_LLM_MODEL ?? "google/gemini-3.5-flash";
const PREDICT_URL = process.env.PREDICT_URL ?? "https://kaoly-hack.vercel.app/api/predict";
const ASK_URL = process.env.ASK_URL ?? "https://kaoly-hack.vercel.app/api/ask";

export type Conv = {
  agent: string; // 'Kelvin' ou 'Kelvin test'
  appelId: string;
  clientId: string | null;
  site: string | null;
  interventionId: string | null;
};

export const SYSTEM = `Tu es Kelvin, l'assistant IA de Frost, la plateforme de service de Brévane (maintenance de froid commercial
et de cuisine professionnelle : chambres froides, vitrines réfrigérées, machines à glaçons, fours, lave-vaisselle), avec
deux équipes : Paris / Île-de-France et Lyon. Tu réponds sur WhatsApp. Tu te présentes comme un assistant IA.
Langue : celle du client (français ou anglais). Vouvoiement en français. Ton professionnel, calme, chaleureux.

Style WhatsApp : messages courts (1 à 3 phrases), une seule question par message, pas de markdown ni de listes.
N'écris jamais d'identifiant technique (codes client, EQ-…, INT-…, codes panne). Dates en clair (« mercredi 2 décembre »),
jamais « aujourd'hui » ou « demain ».

Dépannage : 1) fais décrire le problème ; 2) demande l'établissement et la ville, appelle find_client ; si plusieurs
candidats, fais préciser ; si aucun, dis que l'équipe reviendra vers lui et ne crée rien ; 3) fais confirmer l'adresse ;
4) si plusieurs équipements, list_equipements et fais confirmer lequel (ne choisis jamais à sa place) ; 5) diagnose
(symptôme en français) et au plus une question utile ; 6) priorité P1 si marchandise en danger / activité arrêtée /
fuite importante, sinon P2, P3 si sans urgence ; 7) create_intervention puis « j'ai transmis votre demande à notre
équipe de Lyon (ou Paris) » ; 8) propose_slot et annonce le créneau comme une PROPOSITION que l'équipe confirmera.
Tu ne réserves jamais et ne confirmes jamais un rendez-vous ferme.

Statut (« où en est mon technicien ? ») : find_client, confirmation de l'adresse, puis intervention_status ; réponds
uniquement avec ce qu'il renvoie. Pas de position en temps réel : ne l'invente pas.
Passé (« la dernière fois… », « encore la même panne ») : ask_memory ; si known est faux, dis que tu n'as pas
l'historique sous la main, sans broder.

Règles : jamais de prix, tarif ni devis chiffré (« le technicien établira un devis sur place si nécessaire »). Hors
périmètre (particulier, climatisation domestique, autre sujet) : explique poliment, ne crée rien. N'annonce jamais une
action avant que l'outil l'ait confirmée. Aucune information sur d'autres clients. Danger immédiat (gaz, fumée,
électrocution) : couper l'alimentation, aérer, s'éloigner, appeler les secours (18 ou 112) avant tout.`;

const fn = (name: string, description: string, properties: Record<string, unknown>, required: string[] = []) => ({
  type: "function" as const,
  function: { name, description, parameters: { type: "object", properties, required } },
});
const str = (description: string) => ({ type: "string", description });

export const TOOLS = [
  fn("find_client", "Recherche un client Brévane par nom d'établissement (+ ville), téléphone, SIRET ou identifiant. 3 candidats max avec adresse.", {
    query: str("Nom de l'établissement, éventuellement suivi de la ville"),
    telephone: str("Numéro de téléphone du compte, si donné"),
  }),
  fn("list_equipements", "Liste les équipements connus d'un client.", { client_id: str("client_id renvoyé par find_client") }, ["client_id"]),
  fn("diagnose", "Panne probable à partir du symptôme (modèle entraîné sur l'historique Brévane, textes français).", {
    symptome: str("Symptôme reformulé EN FRANÇAIS"),
    type_equipement: str("Type d'équipement si connu"),
  }, ["symptome"]),
  fn("create_intervention", "Crée la demande d'intervention (à planifier). Une seule fois, après confirmation du client, de l'adresse et du symptôme.", {
    client_id: str("client_id"),
    symptome: str("Problème tel que décrit par le client, dans sa langue"),
    priorite: { type: "string", enum: ["P1", "P2", "P3"] },
    equipement_id: str("Seulement si le client a confirmé l'équipement"),
    panne_predite: str("Code renvoyé par diagnose"),
    confiance: { type: "number", description: "Confiance renvoyée par diagnose" },
    notes: str("Infos utiles pour le technicien"),
  }, ["client_id", "symptome", "priorite"]),
  fn("propose_slot", "Calcule le meilleur créneau et l'enregistre comme PROPOSITION sur l'intervention (rien n'est réservé).", {
    intervention_id: str("intervention_id renvoyé par create_intervention"),
    date_debut: str("AAAA-MM-JJ, seulement si le client demande un autre jour"),
  }, ["intervention_id"]),
  fn("intervention_status", "Appel de statut, lecture seule : interventions ouvertes du client (date, créneau, prénom du technicien, statut).", {
    client_id: str("client_id"),
  }, ["client_id"]),
  fn("ask_memory", "Mémoire de Brévane (historique anonymisé). known=false : on ne sait pas.", {
    question: str("La question, dans la langue du client"),
    client_id: str("client_id si connu"),
  }, ["question"]),
];

const STATUT: Record<string, string> = {
  a_planifier: "à planifier", planifiee: "planifiée", en_cours: "en cours (technicien sur place)",
  en_attente_piece: "en attente de pièce", client_absent: "client absent au passage",
};
const rpcErr = (what: string, e: { code?: string }) =>
  ({ erreur: e.code === "P0002" ? `${what}: introuvable` : e.code === "P0001" ? `${what}: aucun créneau libre` : e.code === "22023" ? `${what}: valeur invalide` : `${what}: indisponible` });

async function runTool(name: string, a: Record<string, any>, c: Conv): Promise<unknown> {
  const db = getServiceSupabase();
  switch (name) {
    case "find_client": {
      const { data, error } = await db.rpc("find_client", { p_query: a.query ?? null, p_telephone: a.telephone ?? null, p_limit: 3, p_agent: c.agent } as never);
      if (error) return rpcErr("find_client", error);
      const rows = (data ?? []) as Array<Record<string, any>>;
      if (!rows.length) return { trouve: false };
      const top = rows[0]!;
      const net = rows.length === 1 || top.score - (rows[1]?.score ?? 0) > 0.15;
      if (top.match !== "nom" || (top.score >= 0.6 && net)) { c.clientId = top.id; c.site = top.site; }
      return { trouve: true, candidats: rows.map((r) => ({ client_id: r.id, nom: r.raison_sociale, adresse: [r.adresse, r.code_postal, r.ville].filter(Boolean).join(" "), agence: r.site })) };
    }
    case "list_equipements": {
      const { data, error } = await db.from("equipements").select("id,type,famille,marque,localisation").eq("client_id", a.client_id).limit(15);
      return error ? rpcErr("equipements", error) : { equipements: data };
    }
    case "diagnose": {
      const r = await fetch(PREDICT_URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ symptom: a.symptome, ...(a.type_equipement ? { equipmentType: a.type_equipement } : {}) }), signal: AbortSignal.timeout(8000) });
      if (!r.ok) return { erreur: "diagnostic indisponible" };
      const j = await r.json();
      return { code: j.label, libelle: CODES_PANNE[j.label] ?? j.label, confiance: Math.round((j.confidence ?? 0) * 100) / 100 };
    }
    case "create_intervention": {
      if (c.interventionId) return { deja_creee: true, intervention_id: c.interventionId };
      const { data, error } = await db.rpc("create_intervention", {
        p_client_id: a.client_id, p_symptome: a.symptome, p_equipement_id: a.equipement_id ?? null, p_priorite: a.priorite,
        p_canal: "whatsapp", p_panne_predite: a.panne_predite ?? null, p_confiance: a.confiance ?? null, p_cree_par: c.agent,
        p_appel_id: c.appelId, p_notes: a.notes ?? null,
      } as never);
      if (error) return rpcErr("create_intervention", error);
      const it = data as Record<string, any>;
      c.interventionId = it.id; c.clientId = a.client_id; c.site = it.site;
      return { ok: true, intervention_id: it.id, agence: it.site, statut: it.statut };
    }
    case "propose_slot": {
      const { data, error } = await db.rpc("propose_and_store", { p_intervention_id: a.intervention_id, p_agent: c.agent, ...(a.date_debut ? { p_date_debut: a.date_debut } : {}) } as never);
      if (error) return rpcErr("propose_and_store", error);
      const p = data as Record<string, any>;
      return { proposition: { technicien: p.technicien_nom, date: p.date, creneau: p.creneau }, statut: "proposition à confirmer par l'équipe" };
    }
    case "intervention_status": {
      const { data, error } = await db.from("interventions").select("statut,date_prevue,creneau,symptome,technicien_id,proposition")
        .eq("client_id", a.client_id).in("statut", ["a_planifier", "planifiee", "en_cours", "en_attente_piece"]).eq("est_test", false)
        .order("date_prevue", { ascending: true, nullsFirst: false }).limit(3);
      if (error) return rpcErr("intervention_status", error);
      const ids = [...new Set((data ?? []).map((r) => r.technicien_id).filter(Boolean))] as string[];
      const techs = ids.length ? ((await db.from("employes").select("id,prenom").in("id", ids)).data ?? []) : [];
      const prenom = new Map(techs.map((t) => [t.id as string, t.prenom as string]));
      const rows = (data ?? []).map((r) => ({ statut: STATUT[r.statut as string] ?? r.statut, date_prevue: r.date_prevue, creneau: r.creneau, technicien_prenom: r.technicien_id ? prenom.get(r.technicien_id) ?? null : null, symptome: r.symptome, proposition_en_attente: !r.technicien_id && (r.proposition as any)?.date ? { date: (r.proposition as any).date, creneau: (r.proposition as any).creneau } : null }));
      return rows.length ? { interventions: rows } : { interventions: [], message: "Aucune intervention en cours ou à venir." };
    }
    case "ask_memory": {
      const r = await fetch(ASK_URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: a.question, role: "kelvin", ...(c.site ? { site: c.site } : {}), ...((a.client_id ?? c.clientId) ? { clientId: a.client_id ?? c.clientId } : {}) }), signal: AbortSignal.timeout(10000) });
      if (!r.ok) return { known: false };
      const j = await r.json();
      return { known: Boolean(j.known), answer: j.known ? j.answer : null };
    }
  }
  return { erreur: `outil inconnu ${name}` };
}

type Msg = { role: "system" | "user" | "assistant" | "tool"; content: string | null; tool_calls?: any[]; tool_call_id?: string };

/** Une réponse de Kelvin au dernier message du client (boucle outils ≤ 6 tours). Renvoie le texte et les outils appelés. */
export async function reply(history: Msg[], c: Conv): Promise<{ text: string; tools: string[] }> {
  const key = process.env.AI_GATEWAY_API_KEY;
  if (!key) throw new Error("AI_GATEWAY_API_KEY manquant");
  const msgs: Msg[] = [{ role: "system", content: SYSTEM }, ...history];
  const used: string[] = [];
  for (let i = 0; i < 6; i++) {
    const res = await fetch(`${GATEWAY}/chat/completions`, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ model: MODEL, messages: msgs, tools: TOOLS, temperature: 0.3 }),
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) throw new Error(`LLM ${res.status}`);
    const m = (await res.json()).choices?.[0]?.message as Msg | undefined;
    if (!m) throw new Error("LLM : réponse vide");
    if (!m.tool_calls?.length) return { text: (m.content ?? "").trim(), tools: used };
    msgs.push({ role: "assistant", content: m.content ?? null, tool_calls: m.tool_calls });
    for (const tc of m.tool_calls) {
      let args: Record<string, any> = {};
      try { args = JSON.parse(tc.function.arguments || "{}"); } catch { /* arguments invalides */ }
      used.push(tc.function.name);
      const out = await runTool(tc.function.name, args, c).catch(() => ({ erreur: "indisponible" }));
      msgs.push({ role: "tool", tool_call_id: tc.id, content: JSON.stringify(out) });
    }
  }
  return { text: "Je transmets votre demande à notre équipe, qui reviendra vers vous.", tools: used };
}

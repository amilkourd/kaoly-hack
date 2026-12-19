import type { Tables } from "@kaoly/shared";
import { db } from "./supabase";

/** Debug only: `?tests=1` in the URL shows rows marked est_test (build agents' test data). No UI control. */
export function showTests(): boolean {
  return typeof window !== "undefined" && new URLSearchParams(window.location.search).get("tests") === "1";
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function real<Q extends { eq: (c: string, v: boolean) => any }>(q: Q): Q {
  return showTests() ? q : q.eq("est_test", false);
}

const RPC_MESSAGES: Record<string, string> = {
  P0002: "This request no longer exists.",
  P0001: "This slot is already taken.",
  "22023": "A value was rejected by the server.",
};

/** RPC/PostgREST errors carry French messages: show our own English text keyed on the code. */
export function friendlyError(action: string, error: { code?: string | null }): Error {
  const code = error.code ?? "";
  return new Error(RPC_MESSAGES[code] ?? `${action} failed${code ? ` (code ${code})` : ""}.`);
}

type Intervention = Tables<"interventions">;

export type QueueItem = Intervention & {
  clients: { raison_sociale: string; enseigne: string | null; adresse: string | null; code_postal: string | null; ville: string | null; telephone: string | null; lat: number | null; lng: number | null } | null;
  equipements: { type: string | null; marque: string | null; modele: string | null } | null;
  employes: { prenom: string | null; nom: string | null; lat: number | null; lng: number | null } | null;
};

export const QUEUE_SELECT =
  "*, clients(raison_sociale, enseigne, adresse, code_postal, ville, telephone, lat, lng), equipements(type, marque, modele), employes(prenom, nom, lat, lng)";

/** Requests created after the import (Kelvin, WhatsApp, office) that are still open. */
const OPEN = "(a_planifier,planifiee,en_cours,en_attente_piece,client_absent)";

export async function fetchDemoDay(): Promise<string> {
  const { data, error } = await db().rpc("demo_today");
  if (error) throw friendlyError("Loading the demo day", error);
  return String(data);
}

export async function fetchQueue(day: string): Promise<{ incoming: QueueItem[]; planned: QueueItem[] }> {
  const [inc, plan] = await Promise.all([
    real(db().from("interventions").select(QUEUE_SELECT).neq("cree_par", "import").filter("statut", "in", OPEN)).order("created_at", { ascending: false }).limit(100),
    real(db().from("interventions").select(QUEUE_SELECT).eq("date_prevue", day)).order("creneau", { ascending: true }).limit(500),
  ]);
  if (inc.error) throw friendlyError("Loading incoming requests", inc.error);
  if (plan.error) throw friendlyError("Loading the demo day plan", plan.error);
  return { incoming: inc.data as unknown as QueueItem[], planned: plan.data as unknown as QueueItem[] };
}

export async function fetchOne(id: string): Promise<QueueItem | null> {
  const { data, error } = await real(db().from("interventions").select(QUEUE_SELECT).eq("id", id)).maybeSingle();
  if (error) throw friendlyError("Loading the request", error);
  return data as unknown as QueueItem | null;
}

export type Detail = {
  actions: Tables<"agent_actions">[];
  calls: Tables<"appels">[];
  messages: Tables<"messages">[];
  reports: Tables<"rapports">[];
  medias: Tables<"medias">[];
  validations: Tables<"validations">[];
};

export async function fetchDetail(id: string): Promise<Detail> {
  const s = db();
  const [actions, calls, messages, reports, medias, validations] = await Promise.all([
    real(s.from("agent_actions").select("*").eq("objet_id", id)).order("created_at", { ascending: true }).limit(200),
    real(s.from("appels").select("*").eq("intervention_id", id)).order("started_at", { ascending: true }),
    real(s.from("messages").select("*").eq("intervention_id", id)).order("created_at", { ascending: true }),
    real(s.from("rapports").select("*").eq("intervention_id", id)).order("created_at", { ascending: false }),
    real(s.from("medias").select("*").eq("intervention_id", id)).order("created_at", { ascending: false }),
    real(s.from("validations").select("*").eq("objet_type", "intervention").eq("objet_id", id)).order("created_at", { ascending: false }),
  ]);
  for (const [name, r] of Object.entries({ actions, calls, messages, reports, medias, validations })) {
    if (r.error) throw friendlyError(`Loading ${name}`, r.error);
  }
  return {
    actions: actions.data ?? [],
    calls: calls.data ?? [],
    messages: messages.data ?? [],
    reports: reports.data ?? [],
    medias: medias.data ?? [],
    validations: validations.data ?? [],
  };
}

export type Slot = { technicien_id: string; technicien_nom: string; specialite: string; date: string; creneau: string; distance_km: number; charge_jour: number; planning_connu: boolean; score: number };

export async function proposeSlots(id: string): Promise<Slot[]> {
  const { data, error } = await db().rpc("propose_slot", { p_intervention_id: id, p_agent: "bureau_console" });
  if (error) throw friendlyError("Suggesting a technician", error);
  return (data ?? []) as Slot[];
}

export async function assignTech(id: string, slot: { technicien_id: string; date: string; creneau: string }, role: string) {
  const { data, error } = await db().rpc("assign_tech", { p_intervention_id: id, p_technicien_id: slot.technicien_id, p_date: slot.date, p_creneau: slot.creneau, p_par: role });
  if (error) throw friendlyError("Assigning the technician", error);
  return data;
}

export async function acceptProposition(p: { id: string; role: string; seconds: number; change?: { technicien_id: string; date: string; creneau: string } }) {
  const { data, error } = await db().rpc("accept_proposition", {
    p_intervention_id: p.id,
    p_role: p.role,
    p_duree_sec: Math.round(p.seconds * 10) / 10,
    ...(p.change ? { p_technicien_id: p.change.technicien_id, p_date: p.change.date, p_creneau: p.change.creneau } : {}),
  });
  if (error) throw friendlyError("Accepting the proposal", error);
  return data;
}

export async function logValidation(p: { id: string; decision: "valide" | "rejete"; seconds: number; role: string; before: Record<string, unknown> }) {
  const { data, error } = await db().rpc("log_validation", {
    p_objet_type: "intervention",
    p_objet_id: p.id,
    p_decision: p.decision,
    p_duree_sec: Math.round(p.seconds * 10) / 10,
    p_role: p.role,
    p_avant: p.before as never,
  });
  if (error) throw friendlyError("Saving the decision", error);
  return data as unknown as Tables<"validations">;
}

export type Planning = { techs: { id: string; name: string; site: "paris" | "lyon" }[] };

export async function fetchWorkingTechs(day: string): Promise<{ id: string; name: string; site: "paris" | "lyon"; lat: number | null; lng: number | null }[]> {
  const { data, error } = await db().from("planning").select("technicien_id, statut, employes(prenom, nom, site, lat, lng)").eq("date", day).eq("statut", "travail");
  if (error) throw friendlyError("Loading the planning", error);
  type Row = { technicien_id: string; employes: { prenom: string | null; nom: string | null; site: string; lat: number | null; lng: number | null } | null };
  return ((data ?? []) as unknown as Row[])
    .map((r) => ({
      id: r.technicien_id,
      name: [r.employes?.prenom, r.employes?.nom].filter(Boolean).join(" ") || r.technicien_id,
      site: (r.employes?.site === "lyon" ? "lyon" : "paris") as "paris" | "lyon",
      lat: r.employes?.lat ?? null,
      lng: r.employes?.lng ?? null,
    }))
    .sort((a, b) => a.site.localeCompare(b.site) || a.name.localeCompare(b.name));
}

/** Live call to the diagnostic model (POST /api/predict, same origin). */
export async function predictLive(symptom: string, equipmentType?: string | null): Promise<{ label: string; confidence: number; modelRunId?: string }> {
  const r = await fetch("/api/predict", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ symptom, equipmentType: equipmentType ?? undefined }),
  });
  if (!r.ok) throw new Error(`the diagnostic model answered HTTP ${r.status}`);
  return r.json();
}

// ───────── helpers ─────────

export function techName(i: QueueItem): string | undefined {
  if (i.employes) return [i.employes.prenom, i.employes.nom].filter(Boolean).join(" ") || undefined;
  return i.tech_initiales ?? undefined;
}

export function equipmentLabel(i: QueueItem): string | undefined {
  if (i.equipements?.type) return [i.equipements.type, i.equipements.marque].filter(Boolean).join(" · ");
  return i.materiel_libre ?? undefined;
}

export function clientLabel(i: QueueItem): string {
  return i.clients?.enseigne || i.clients?.raison_sociale || i.client_id || "Unknown customer";
}

/** Great-circle distance in km (straight line, not a road route). */
export function crowKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Transcript stored as "Agent : …" / "Client : …" lines. */
export function parseTranscript(t: string): { from: "client" | "agent"; text: string }[] {
  const out: { from: "client" | "agent"; text: string }[] = [];
  for (const raw of t.split(/\n+/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^(Agent|Kelvin|Client|Customer)\s*:\s*(.*)$/i);
    if (m) out.push({ from: /client|customer/i.test(m[1]) ? "client" : "agent", text: m[2] });
    else if (out.length) out[out.length - 1].text += ` ${line}`;
    else out.push({ from: "client", text: line });
  }
  return out;
}

export function hhmm(iso: string | null | undefined): string | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Paris" });
}

/** Readable day: "Wed 2 Dec" (add the year only if it is not the demo year). */
export function niceDay(d: string | null | undefined, opts?: { long?: boolean }): string | undefined {
  if (!d) return undefined;
  const x = new Date(/^\d{4}-\d{2}-\d{2}$/.test(d) ? `${d}T12:00:00Z` : d);
  if (Number.isNaN(x.getTime())) return undefined;
  const sameYear = x.getUTCFullYear() === 2026;
  return x.toLocaleDateString("en-GB", {
    weekday: opts?.long ? "long" : "short",
    day: "numeric",
    month: opts?.long ? "long" : "short",
    ...(sameYear ? {} : { year: "numeric" }),
    timeZone: "Europe/Paris",
  });
}

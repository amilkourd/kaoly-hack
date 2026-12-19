import type { Tables } from "@kaoly/shared";
import { db } from "./supabase";

type Intervention = Tables<"interventions">;

export type QueueItem = Intervention & {
  clients: { raison_sociale: string; enseigne: string | null; adresse: string | null; code_postal: string | null; ville: string | null; lat: number | null; lng: number | null } | null;
  equipements: { type: string | null; marque: string | null; modele: string | null } | null;
  employes: { prenom: string | null; nom: string | null; lat: number | null; lng: number | null } | null;
};

export const QUEUE_SELECT =
  "*, clients(raison_sociale, enseigne, adresse, code_postal, ville, lat, lng), equipements(type, marque, modele), employes(prenom, nom, lat, lng)";

/** Requests created after the import (Kelvin, WhatsApp, office) that are still open. */
const OPEN = "(a_planifier,planifiee,en_cours,en_attente_piece,client_absent)";

export async function fetchDemoDay(): Promise<string> {
  const { data, error } = await db().rpc("demo_today");
  if (error) throw new Error(`demo_today: ${error.message}`);
  return String(data);
}

export async function fetchQueue(day: string): Promise<{ incoming: QueueItem[]; planned: QueueItem[] }> {
  const [inc, plan] = await Promise.all([
    db().from("interventions").select(QUEUE_SELECT).neq("cree_par", "import").filter("statut", "in", OPEN).order("created_at", { ascending: false }).limit(100),
    db().from("interventions").select(QUEUE_SELECT).eq("date_prevue", day).order("creneau", { ascending: true }).limit(500),
  ]);
  if (inc.error) throw new Error(`interventions (incoming): ${inc.error.message}`);
  if (plan.error) throw new Error(`interventions (${day}): ${plan.error.message}`);
  return { incoming: inc.data as unknown as QueueItem[], planned: plan.data as unknown as QueueItem[] };
}

export async function fetchOne(id: string): Promise<QueueItem | null> {
  const { data, error } = await db().from("interventions").select(QUEUE_SELECT).eq("id", id).maybeSingle();
  if (error) throw new Error(`intervention ${id}: ${error.message}`);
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
    s.from("agent_actions").select("*").eq("objet_id", id).order("created_at", { ascending: true }).limit(200),
    s.from("appels").select("*").eq("intervention_id", id).order("started_at", { ascending: true }),
    s.from("messages").select("*").eq("intervention_id", id).order("created_at", { ascending: true }),
    s.from("rapports").select("*").eq("intervention_id", id).order("created_at", { ascending: false }),
    s.from("medias").select("*").eq("intervention_id", id).order("created_at", { ascending: false }),
    s.from("validations").select("*").eq("objet_type", "intervention").eq("objet_id", id).order("created_at", { ascending: false }),
  ]);
  for (const [name, r] of Object.entries({ actions, calls, messages, reports, medias, validations })) {
    if (r.error) throw new Error(`${name}: ${r.error.message}`);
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
  if (error) throw new Error(`propose_slot: ${error.message}`);
  return (data ?? []) as Slot[];
}

export async function assignTech(id: string, slot: { technicien_id: string; date: string; creneau: string }, role: string) {
  const { data, error } = await db().rpc("assign_tech", { p_intervention_id: id, p_technicien_id: slot.technicien_id, p_date: slot.date, p_creneau: slot.creneau, p_par: role });
  if (error) throw new Error(`assign_tech: ${error.message}`);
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
  if (error) throw new Error(`log_validation: ${error.message}`);
  return data as unknown as Tables<"validations">;
}

export type Planning = { techs: { id: string; name: string; site: "paris" | "lyon" }[] };

export async function fetchWorkingTechs(day: string): Promise<{ id: string; name: string; site: "paris" | "lyon"; lat: number | null; lng: number | null }[]> {
  const { data, error } = await db().from("planning").select("technicien_id, statut, employes(prenom, nom, site, lat, lng)").eq("date", day).eq("statut", "travail");
  if (error) throw new Error(`planning: ${error.message}`);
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
  if (!r.ok) throw new Error(`/api/predict ${r.status}`);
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

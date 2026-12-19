/**
 * Lecture SQL directe (sans index) : historique réel de l'équipement / du client dans
 * interventions + rapports + medias, anonymisé à la volée. Lignes de test exclues.
 */
import { getServiceSupabase } from "@kaoly/shared";
import { anonymize } from "../anonymize";
import { faultWords } from "./faults";
import type { BrainSource } from "./types";

type Row = Record<string, unknown>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sb = () => getServiceSupabase() as any;
const A = (s: unknown) => (s == null || s === "" ? null : anonymize(String(s)).text);
const dateOf = (r: Row) => (r.debut ?? r.date_prevue ?? r.date_demande ?? null) as string | null;
const DONE = new Set(["terminee", "client_absent", "en_attente_piece"]);
const TYPE_EN: Record<string, string> = {
  depannage: "Repair", revisite: "Follow-up visit", preventive: "Preventive", controle_etancheite: "Leak check",
  installation: "Installation", visite_devis: "Quote visit",
};

export type Scope = { interventionId?: string; equipementId?: string; clientId?: string };

export async function resolveScope(s: Scope): Promise<Scope & { site?: string }> {
  if (!s.interventionId || (s.equipementId && s.clientId)) return s;
  const { data } = await sb().from("interventions").select("equipement_id, client_id, site").eq("id", s.interventionId).maybeSingle();
  return { ...s, equipementId: s.equipementId ?? data?.equipement_id ?? undefined, clientId: s.clientId ?? data?.client_id ?? undefined, site: data?.site };
}

function interventionSource(r: Row, eqTypes: Map<string, string> = new Map()): BrainSource {
  const parts = [
    r.symptome ? `Reported: ${A(r.symptome)}` : null,
    r.code_panne ? `Fault: ${faultWords(String(r.code_panne))}` : null,
    r.compte_rendu ? `Report: ${A(r.compte_rendu)}` : null,
    r.resultat ? `Outcome: ${r.resultat}` : null,
  ].filter(Boolean);
  const d = dateOf(r);
  return {
    id: `intervention:${r.id}`,
    type: "intervention",
    title: [TYPE_EN[String(r.type)] ?? r.type ?? "Intervention", eqTypes.get(String(r.equipement_id)), d ? String(d).slice(0, 10) : null].filter(Boolean).join(" · "),
    date: d,
    site: (r.site as string) ?? null,
    snippet: parts.join(" · ") || "No report text.",
    interventionId: String(r.id),
    ...(r.equipement_id ? { equipementId: String(r.equipement_id) } : {}),
    href: `/bureau?intervention=${encodeURIComponent(String(r.id))}`,
  };
}

/** Historique terminé de l'équipement (sinon du client), le plus récent d'abord, + rapports et médias terrain. */
export async function directHistory(scope: Scope, limit = 6): Promise<BrainSource[]> {
  const s = await resolveScope(scope);
  const out: BrainSource[] = [];
  const cols = "id, site, type, statut, symptome, code_panne, compte_rendu, resultat, debut, date_prevue, date_demande, equipement_id, client_id";
  // Équipement ET client : une question peut porter sur la machine (« ce groupe froid ») ou sur le client (« chez ce client »).
  const read = async (col: "equipement_id" | "client_id", val: string | undefined, n: number) => {
    if (!val) return [] as Row[];
    const { data } = await sb().from("interventions").select(cols).eq(col, val).eq("est_test", false)
      .order("date_prevue", { ascending: false, nullsFirst: false }).limit(60);
    return ((data ?? []) as Row[])
      .filter((r) => DONE.has(String(r.statut)) || r.compte_rendu)
      .sort((a, b) => String(dateOf(b) ?? "").localeCompare(String(dateOf(a) ?? "")))
      .slice(0, n);
  };
  const [eqHist, clHist] = await Promise.all([read("equipement_id", s.equipementId, limit), read("client_id", s.clientId, 8)]);
  const hist: Row[] = [];
  for (const r of [...eqHist, ...clHist]) if (!hist.some((h) => h.id === r.id)) hist.push(r);
  const eqIds = [...new Set(hist.map((h) => h.equipement_id).filter(Boolean) as string[])];
  const eqTypes = new Map<string, string>();
  if (eqIds.length) {
    const { data: eqs } = await sb().from("equipements").select("id, type").in("id", eqIds);
    for (const e of (eqs ?? []) as Row[]) if (e.type) eqTypes.set(String(e.id), String(e.type));
  }
  out.push(...hist.map((r) => interventionSource(r, eqTypes)));

  // Rapports et médias terrain (dont ceux de l'intervention en cours : la vidéo qu'on vient de filmer)
  const ids = [...new Set([s.interventionId, ...hist.map((h) => String(h.id))].filter(Boolean) as string[])];
  if (ids.length) {
    const [{ data: reps }, { data: meds }] = await Promise.all([
      sb().from("rapports").select("id, intervention_id, panne_constatee, code_panne, resultat, texte, created_at").in("intervention_id", ids).eq("est_test", false).order("created_at", { ascending: false }).limit(10),
      sb().from("medias").select("id, intervention_id, type, storage_bucket, storage_path, contexte, created_at").in("intervention_id", ids).eq("est_test", false).order("created_at", { ascending: false }).limit(10),
    ]);
    for (const r of (reps ?? []) as Row[]) {
      out.unshift({
        id: `report:${r.id}`, type: "report", title: `Field report · ${String(r.created_at).slice(0, 10)}`, date: r.created_at as string,
        site: s.site ?? null, snippet: [r.panne_constatee && `Found: ${A(r.panne_constatee)}`, r.code_panne && `Fault: ${faultWords(String(r.code_panne))}`, r.texte && A(r.texte)].filter(Boolean).join(" · "),
        interventionId: String(r.intervention_id),
      });
    }
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
    for (const m of (meds ?? []) as Row[]) {
      const ctx = (m.contexte ?? {}) as Row;
      const text = A(ctx.transcription ?? ctx.texte ?? ctx.description ?? ctx.note ?? null);
      out.unshift({
        id: `field_media:${m.id}`, type: "field_media", title: `Field ${m.type ?? "media"} · ${String(m.created_at).slice(0, 10)}`, date: m.created_at as string,
        site: s.site ?? null, snippet: text ?? `${m.type ?? "Media"} filmed on site${m.duree_sec ? ` (${m.duree_sec} s)` : ""}.`,
        interventionId: String(m.intervention_id),
        ...(base && m.storage_path ? { mediaUrl: `${base}/storage/v1/object/public/${m.storage_bucket ?? "medias"}/${m.storage_path}` } : {}),
      });
    }
  }
  return out;
}

/** Libellé de la fiche (nom commercial du client, type d'équipement) pour situer la question. */
export async function scopeLabel(s: Scope): Promise<string | null> {
  const parts: string[] = [];
  if (s.clientId) {
    const { data } = await sb().from("clients").select("enseigne, raison_sociale").eq("id", s.clientId).maybeSingle();
    const name = data?.enseigne ?? data?.raison_sociale;
    if (name) parts.push(`client « ${name} »`);
  }
  if (s.equipementId) {
    const { data } = await sb().from("equipements").select("type").eq("id", s.equipementId).maybeSingle();
    if (data?.type) parts.push(`équipement « ${data.type} »`);
  }
  return parts.length ? parts.join(", ") : null;
}

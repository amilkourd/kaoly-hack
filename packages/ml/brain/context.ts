/** contextFor(interventionId) : ce qu'on sait de la machine avant d'y aller (lecture SQL directe via context_for). */
import { getServiceSupabase } from "@kaoly/shared";
import { T } from "./schema";
import type { BrainSource, ContextForResponse } from "./types";
import { directHistory } from "./direct";
import { faultWords } from "./faults";

const fmtDate = (d: string | null) => {
  if (!d) return null;
  const x = new Date(d);
  return Number.isNaN(x.getTime()) ? d : x.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" });
};

export async function contextFor(interventionId: string): Promise<ContextForResponse> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = getServiceSupabase() as any;
  const { data, error } = await sb.rpc(T.contextFor, { p_intervention_id: interventionId });
  if (error) {
    if (error.code === "P0002") return { lastIntervention: null, summary: null, sources: [] }; // intervention inconnue
    return contextFromHistory(interventionId);
  }
  const ctx = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | null;
  const last = (ctx?.last_intervention ?? null) as Record<string, unknown> | null;
  const sources: BrainSource[] = [];
  if (last) {
    const id = String(last.id);
    const found = (last.panne_constatee ?? last.compte_rendu ?? null) as string | null;
    sources.push({
      id: `intervention:${id}`,
      type: "intervention",
      title: `Last visit · ${String(last.date ?? "").slice(0, 10)}`,
      date: (last.date as string) ?? null,
      site: (last.site as string) ?? null,
      snippet: [
        last.symptome && `Reported: ${last.symptome}`,
        found && `Found: ${found}`,
        last.code_panne && `Fault: ${faultWords(String(last.code_panne))}`,
        last.resultat && `Outcome: ${last.resultat}`,
      ].filter(Boolean).join(" · "),
      interventionId: id,
      ...(ctx?.equipement_id ? { equipementId: String(ctx.equipement_id) } : {}),
      href: `/bureau?intervention=${encodeURIComponent(id)}`,
    });
    for (const m of (Array.isArray(last.medias) ? last.medias : []) as Record<string, unknown>[]) {
      sources.push({
        id: `field_media:${m.id}`, type: "field_media", title: `Field ${m.type ?? "media"} · ${String(m.created_at ?? "").slice(0, 10)}`,
        date: (m.created_at as string) ?? null, site: (last.site as string) ?? null,
        snippet: `${m.type ?? "Media"} filmed on site${m.duree_sec ? ` (${m.duree_sec} s)` : ""}.`,
        interventionId: id, ...(m.url ? { mediaUrl: String(m.url) } : {}),
      });
    }
  }
  const lastIntervention = last
    ? {
        id: String(last.id),
        date: (last.date as string) ?? null,
        type: (last.type as string) ?? null,
        codePanne: (last.code_panne as string) ?? null,
        summary: ((last.panne_constatee ?? last.compte_rendu ?? last.symptome ?? null) as string | null),
      }
    : null;
  const summary = lastIntervention
    ? `Last visit: ${lastIntervention.summary ? lastIntervention.summary.replace(/\.\s*$/, "") + ", " : ""}${fmtDate(lastIntervention.date) ?? "date unknown"}`
    : null;
  return { lastIntervention, summary, sources };
}

/** Repli : dernière intervention terminée sur la même machine (sinon le même client), hors intervention en cours. */
async function contextFromHistory(interventionId: string): Promise<ContextForResponse> {
  const sources = await directHistory({ interventionId });
  const last = sources.find((s) => s.type === "intervention" && s.interventionId !== interventionId) ?? null;
  const rep = last?.snippet.match(/Report: ([^·]+)/)?.[1]?.trim() ?? null;
  return {
    lastIntervention: last
      ? { id: last.interventionId!, date: last.date, type: last.title.split(" · ")[0], codePanne: last.snippet.match(/Fault: ([A-Z]+-\d+|AUTRE)/)?.[1] ?? null, summary: rep }
      : null,
    summary: last ? `Last visit: ${rep ? rep.replace(/\.$/, "") + ", " : ""}${fmtDate(last.date) ?? "date unknown"}` : null,
    sources,
  };
}

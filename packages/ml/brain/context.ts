/** contextFor(interventionId) : ce qu'on sait de la machine avant d'y aller (lecture SQL directe via context_for). */
import { getServiceSupabase } from "@kaoly/shared";
import { T, toBrainSource, toSourceRow } from "./schema";
import type { BrainSource, ContextForResponse } from "./types";
import { directHistory } from "./direct";

const fmtDate = (d: string | null) => {
  if (!d) return null;
  const x = new Date(d);
  return Number.isNaN(x.getTime()) ? d : x.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" });
};

export async function contextFor(interventionId: string): Promise<ContextForResponse> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sb = getServiceSupabase() as any;
  const { data, error } = await sb.rpc(T.contextFor, { p_intervention_id: interventionId });
  if (error) return contextFromHistory(interventionId); // context_for pas encore en base : lecture directe
  const ctx = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | null;
  if (!ctx) return { lastIntervention: null, summary: null, sources: [] };

  const last = (ctx.last_intervention ?? ctx.derniere_intervention ?? ctx.lastIntervention ?? null) as Record<string, unknown> | null;
  const rawSources = (ctx.sources ?? ctx.history ?? ctx.historique ?? []) as Record<string, unknown>[];
  const sources: BrainSource[] = (Array.isArray(rawSources) ? rawSources : []).map((r) => toBrainSource(toSourceRow(r)));

  const lastIntervention = last
    ? {
        id: String(last.id ?? last.intervention_id ?? ""),
        date: (last.date ?? last.debut ?? last.date_prevue ?? null) as string | null,
        type: (last.type ?? null) as string | null,
        codePanne: (last.code_panne ?? null) as string | null,
        summary: (last.compte_rendu ?? last.panne_constatee ?? last.symptome ?? last.summary ?? null) as string | null,
      }
    : null;
  const summary =
    lastIntervention?.summary
      ? `Last visit: ${lastIntervention.summary.replace(/\.$/, "")}, ${fmtDate(lastIntervention.date) ?? "date unknown"}`
      : lastIntervention
        ? `Last visit: ${fmtDate(lastIntervention.date) ?? "date unknown"}`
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

/** Indexation (serveur) : v_brain_sources → embeddings → brain_chunks. Écrit avec la clé service_role. */
import { getServiceSupabase } from "@kaoly/shared";
import { embed } from "./gateway";
import { T, toChunkInsert, toSourceRow, type SourceRow } from "./schema";

/* Les tables du Cerveau ne sont pas encore dans les types générés : client non typé ici. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const sbAny = () => getServiceSupabase() as any;

export async function indexRows(rows: SourceRow[]): Promise<number> {
  const todo = rows.filter((r) => r.content && r.content.trim().length > 0);
  if (!todo.length) return 0;
  const sb = sbAny();
  let n = 0;
  for (let i = 0; i < todo.length; i += 128) {
    const batch = todo.slice(i, i + 128);
    const vecs = await embed(batch.map((r) => [r.title, r.content].filter(Boolean).join("\n")));
    const { error } = await sb.from(T.chunks).upsert(batch.map((r, k) => toChunkInsert(r, vecs[k])), { onConflict: "source_id" });
    if (error) throw error;
    n += batch.length;
  }
  return n;
}

/**
 * Indexation au vol : les sources de cette intervention / cet équipement / ce client absentes de brain_chunks.
 * C'est ce qui rend cherchable tout de suite la vidéo qu'on vient de filmer.
 */
export async function indexScope(scope: { interventionId?: string; equipementId?: string; clientId?: string }): Promise<number> {
  const sb = sbAny();
  const filters: [string, string][] = [];
  if (scope.interventionId) filters.push(["intervention_id", scope.interventionId]);
  if (scope.equipementId) filters.push(["equipement_id", scope.equipementId]);
  if (scope.clientId) filters.push(["client_id", scope.clientId]);
  if (!filters.length) return 0;
  const seen = new Map<string, SourceRow>();
  for (const [col, val] of filters) {
    const { data, error } = await sb.from(T.sources).select("*").eq(col, val).limit(200);
    if (error) throw error;
    for (const r of data ?? []) {
      const s = toSourceRow(r);
      seen.set(s.source_id, s);
    }
  }
  if (!seen.size) return 0;
  const ids = [...seen.keys()];
  const { data: have, error: e2 } = await sb.from(T.chunks).select("source_id").in("source_id", ids);
  if (e2) throw e2;
  const done = new Set((have ?? []).map((h: { source_id: string }) => h.source_id));
  return indexRows(ids.filter((id) => !done.has(id)).map((id) => seen.get(id)!));
}

export async function coverage(): Promise<{ indexed: number; total: number } | null> {
  const { data, error } = await sbAny().from(T.coverage).select("*");
  if (error || !data) return null;
  // Accepte une ligne globale ou une ligne par type/site.
  let indexed = 0, total = 0;
  for (const r of data as Record<string, unknown>[]) {
    indexed += Number(r.indexed ?? r.nb_indexes ?? r.indexed_count ?? 0);
    total += Number(r.total ?? r.nb_sources ?? r.total_count ?? 0);
  }
  return { indexed, total };
}

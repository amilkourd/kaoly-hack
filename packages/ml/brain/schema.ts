/**
 * Seul endroit qui connaît les noms de colonnes de v_brain_sources / brain_chunks / match_brain_chunks.
 * Si backend change un nom, on l'adapte ici.
 */
import type { BrainSource, BrainSourceType } from "./types";

export const T = {
  sources: "v_brain_sources",
  chunks: "brain_chunks",
  coverage: "v_brain_coverage",
  match: "match_brain_chunks",
  contextFor: "context_for",
} as const;

export type SourceRow = {
  source_id: string;
  source_type: string;
  site: string | null;
  date: string | null;
  title: string | null;
  content: string;
  intervention_id: string | null;
  equipement_id: string | null;
  client_id: string | null;
  media_url: string | null;
};

const pick = (r: Record<string, unknown>, ...ks: string[]) => {
  for (const k of ks) if (r[k] !== undefined && r[k] !== null) return r[k];
  return null;
};
const str = (v: unknown) => (v == null ? null : String(v));

/** Normalise une ligne (vue source, chunk ou résultat de match) vers SourceRow. */
export function toSourceRow(r: Record<string, unknown>): SourceRow {
  return {
    source_id: String(pick(r, "source_id", "id")),
    source_type: String(pick(r, "source_type", "type", "kind") ?? "intervention"),
    site: str(pick(r, "site")),
    date: str(pick(r, "date", "source_date", "created_at")),
    title: str(pick(r, "title", "titre")),
    content: String(pick(r, "content", "texte", "text", "contenu") ?? ""),
    intervention_id: str(pick(r, "intervention_id")),
    equipement_id: str(pick(r, "equipement_id")),
    client_id: str(pick(r, "client_id")),
    media_url: str(pick(r, "media_url", "url")),
  };
}

/** Colonnes écrites dans brain_chunks. */
export function toChunkInsert(s: SourceRow, embedding: number[]) {
  return {
    source_id: s.source_id,
    source_type: s.source_type,
    site: s.site,
    date: s.date,
    title: s.title,
    content: s.content,
    intervention_id: s.intervention_id,
    equipement_id: s.equipement_id,
    client_id: s.client_id,
    media_url: s.media_url,
    embedding: JSON.stringify(embedding),
  };
}

const TYPES: BrainSourceType[] = ["intervention", "report", "call", "field_media", "decision", "figure"];

export function toBrainSource(s: SourceRow, similarity?: number): BrainSource {
  const type = (TYPES as string[]).includes(s.source_type) ? (s.source_type as BrainSourceType) : "intervention";
  return {
    id: s.source_id,
    type,
    title: s.title ?? s.source_type,
    date: s.date,
    site: s.site,
    snippet: s.content.length > 280 ? s.content.slice(0, 277) + "…" : s.content,
    ...(s.intervention_id ? { interventionId: s.intervention_id, href: `/bureau?intervention=${encodeURIComponent(s.intervention_id)}` } : {}),
    ...(s.equipement_id ? { equipementId: s.equipement_id } : {}),
    ...(s.media_url ? { mediaUrl: s.media_url } : {}),
    ...(similarity != null ? { similarity: Math.round(similarity * 1000) / 1000 } : {}),
  };
}

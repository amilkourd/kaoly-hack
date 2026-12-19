"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AskBar, type AskSource, type AskStatus } from "@kaoly/ui";
import { db } from "../_lib/supabase";
import { machineName } from "../_lib/faults";

/** Contract: docs/PRODUCT.md §3 bis (POST /api/ask, implemented by ml-data). */
export type BrainSource = {
  id: string;
  type: "intervention" | "report" | "call" | "field_media" | "decision" | "figure";
  title: string;
  date?: string | null;
  site?: string | null;
  snippet?: string | null;
  interventionId?: string | null;
  equipementId?: string | null;
  mediaUrl?: string | null;
  href?: string | null;
};
type BrainAnswer = { known: boolean; answer: string; lang?: string; sources: BrainSource[] };

export type AskContext = {
  role: string;
  site?: string;
  interventionId?: string | null;
  equipementId?: string | null;
  clientId?: string | null;
};

/** Cockpit views cited as figures: shown by what they measure, never by their table name. */
const FIGURE_TITLES: Record<string, string> = {
  v_marge_site: "Margin by site",
  v_delais: "Invoicing delays",
  v_utilisation_techniciens: "Technician utilisation",
  v_flux_argent: "Where the money goes",
  v_admin_hours: "Admin hours",
  v_kpi_ceo: "Cockpit totals",
  v_marge_technicien: "Margin by technician",
  v_marge_panne: "Margin by fault",
  v_marge_client: "Margin by customer",
};

/** Where a source leads: its record in the console, the video, or the screen of the figure. */
function hrefOf(s: BrainSource, role: string): string | null {
  if (s.interventionId) return `/bureau?role=${encodeURIComponent(role)}&intervention=${encodeURIComponent(s.interventionId)}`;
  if (s.href) return s.href;
  if (s.type === "field_media" && s.mediaUrl) return s.mediaUrl;
  return null;
}

const JOB_TYPES: Record<string, string> = {
  depannage: "Repair",
  "dépannage": "Repair",
  revisite: "Return visit",
  maintenance: "Maintenance",
  entretien: "Maintenance",
  installation: "Installation",
  contrat: "Contract visit",
};
const CODE = /\b[A-Z]{2,}\d*(?:-[A-Z0-9/]+)+\b/g;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;

/** Source titles come as "Intervention INT-… — depannage — Groupe de condensation — Client — 2026-11-30": words only, the date goes to the card meta. */
function cleanTitle(title: string): string {
  const parts = title
    .split(/\s+[—–]\s+/)
    .map((x) => x.replace(CODE, "").replace(/^(Intervention|Rapport|Appel|Report|Call)\s*$/i, "").trim())
    .filter((x) => x && !ISO_DAY.test(x))
    .map((x) => JOB_TYPES[x.toLowerCase()] ?? machineName(x) ?? x);
  return parts.join(" · ") || title.replace(CODE, "").trim() || "Record";
}

function toAskSource(s: BrainSource, role: string, k: number): AskSource {
  const figure = s.type === "figure";
  return {
    id: `${s.type}-${s.id}-${k}`,
    type: s.type,
    title: figure ? FIGURE_TITLES[s.title] ?? FIGURE_TITLES[s.id] ?? "Cockpit figure" : cleanTitle(s.title),
    date: s.date ?? null,
    site: s.site ?? null,
    // Figures cite raw view columns: kept out of the card.
    snippet: figure ? null : s.snippet ?? null,
    mediaUrl: s.type === "field_media" ? s.mediaUrl ?? null : null,
    href: hrefOf(s, role),
  };
}

/** Real call to /api/ask; status and answer for AskField / AskAnswer / AskBar. */
export function useAsk(ctx: AskContext) {
  const [value, setValue] = useState("");
  const [asked, setAsked] = useState<string | null>(null);
  const [status, setStatus] = useState<AskStatus>("idle");
  const [answer, setAnswer] = useState<string | null>(null);
  const [sources, setSources] = useState<AskSource[]>([]);
  const [error, setError] = useState<string | null>(null);
  const ctrl = useRef<AbortController | null>(null);
  const ctxRef = useRef(ctx);
  useEffect(() => {
    ctxRef.current = ctx;
  });

  const ask = useCallback(async (question: string) => {
    const text = question.trim();
    if (!text) return;
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    const cx = ctxRef.current;
    setValue(text);
    setAsked(text);
    setStatus("loading");
    setError(null);
    try {
      const r = await fetch("/api/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: c.signal,
        body: JSON.stringify({
          question: text,
          role: cx.role,
          site: cx.site,
          interventionId: cx.interventionId ?? undefined,
          equipementId: cx.equipementId ?? undefined,
          clientId: cx.clientId ?? undefined,
        }),
      });
      if (!r.ok) throw new Error(r.status === 404 ? "The Brain is not available on this deployment yet." : `The Brain answered with an error (HTTP ${r.status}).`);
      const j = (await r.json()) as Partial<BrainAnswer>;
      if (typeof j.answer !== "string" || typeof j.known !== "boolean") throw new Error("The Brain sent an answer this screen cannot read.");
      setAnswer(j.answer.trim() || null);
      setSources(j.known && Array.isArray(j.sources) ? j.sources.map((s, k) => toAskSource(s, cx.role, k)) : []);
      setStatus(j.known ? "answered" : "unknown");
    } catch (e) {
      if (c.signal.aborted) return;
      setError(e instanceof Error && !/fetch/i.test(e.message) ? e.message : "Network error: the Brain could not be reached.");
      setStatus("error");
    }
  }, []);

  const reset = useCallback(() => {
    ctrl.current?.abort();
    setStatus("idle");
    setAsked(null);
    setAnswer(null);
    setSources([]);
    setError(null);
  }, []);

  return { value, setValue, asked, status, answer, sources, error, ask, reset };
}

/** Index coverage from v_brain_coverage: sum of indexed texts over sum of texts to index. Null while absent. */
export function useBrainCoverage() {
  const [coverage, setCoverage] = useState<{ indexed: number; total: number } | null>(null);
  useEffect(() => {
    let off = false;
    void (async () => {
      const q = db() as unknown as { from: (t: string) => { select: (c: string) => PromiseLike<{ data: { indexes: number | string | null; a_indexer: number | string | null }[] | null; error: unknown }> } };
      const { data, error } = await q.from("v_brain_coverage").select("indexes, a_indexer");
      if (off || error || !data || data.length === 0) return;
      const indexed = data.reduce((a, r) => a + Number(r.indexes ?? 0), 0);
      const total = data.reduce((a, r) => a + Number(r.a_indexer ?? 0), 0);
      if (total > 0) setCoverage({ indexed, total });
    })();
    return () => {
      off = true;
    };
  }, []);
  return coverage;
}

/** Complete bar (field, suggestions, answer under it) for /ceo and /labo. */
export function AskBrain(props: AskContext & { suggestions?: string[]; placeholder?: string; className?: string }) {
  const a = useAsk(props);
  const coverage = useBrainCoverage();
  return (
    <AskBar
      className={props.className}
      value={a.value}
      onChange={a.setValue}
      onSubmit={(q) => void a.ask(q)}
      status={a.status}
      answer={a.answer}
      sources={a.sources}
      error={a.error}
      suggestions={props.suggestions}
      coverage={coverage}
      placeholder={props.placeholder ?? "Ask the Brain"}
    />
  );
}

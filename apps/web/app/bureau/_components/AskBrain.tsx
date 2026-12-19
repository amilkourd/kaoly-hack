"use client";
import { useRef, useState, type FormEvent } from "react";
import { SiteBadge } from "@kaoly/ui";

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

type State = { kind: "idle" } | { kind: "asking"; question: string } | { kind: "answered"; question: string; result: BrainAnswer } | { kind: "error"; question: string; message: string };

const TYPE_LABEL: Record<BrainSource["type"], string> = {
  intervention: "Intervention",
  report: "Technician report",
  call: "Call",
  field_media: "Field video",
  decision: "Office decision",
  figure: "Cockpit figure",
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
const titleOf = (s: BrainSource) => (s.type === "figure" ? FIGURE_TITLES[s.title] ?? FIGURE_TITLES[s.id] ?? "Cockpit figure" : s.title);

function day(d?: string | null) {
  if (!d) return null;
  const x = new Date(d);
  return Number.isNaN(x.getTime()) ? d : x.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Paris" });
}

/** Where a source leads: its record in the console, the video, or the screen of the figure. */
function targetOf(s: BrainSource, role: string): { href: string; external: boolean } | null {
  if (s.type === "field_media" && s.mediaUrl) return { href: s.mediaUrl, external: true };
  if (s.interventionId) return { href: `/bureau?role=${encodeURIComponent(role)}&intervention=${encodeURIComponent(s.interventionId)}`, external: false };
  if (s.href) return { href: s.href, external: /^https?:/.test(s.href) };
  if (s.mediaUrl) return { href: s.mediaUrl, external: true };
  return null;
}

export function AskBrain(props: {
  role: string;
  site?: string;
  interventionId?: string | null;
  equipementId?: string | null;
  clientId?: string | null;
  /** Shown under the field; clicking one sends it for real. */
  suggestions?: string[];
  /** e.g. the customer of the open record, to say what "this" refers to. */
  contextLabel?: string | null;
}) {
  const [q, setQ] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });
  const ctrl = useRef<AbortController | null>(null);

  const ask = async (question: string) => {
    const text = question.trim();
    if (!text) return;
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setQ(text);
    setState({ kind: "asking", question: text });
    try {
      const r = await fetch("/api/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: c.signal,
        body: JSON.stringify({
          question: text,
          role: props.role,
          site: props.site,
          interventionId: props.interventionId ?? undefined,
          equipementId: props.equipementId ?? undefined,
          clientId: props.clientId ?? undefined,
        }),
      });
      if (!r.ok) throw new Error(r.status === 404 ? "The Brain is not available on this deployment yet." : `The Brain answered with an error (HTTP ${r.status}).`);
      const j = (await r.json()) as Partial<BrainAnswer>;
      if (typeof j.answer !== "string" || typeof j.known !== "boolean") throw new Error("The Brain sent an answer this screen cannot read.");
      setState({ kind: "answered", question: text, result: { known: j.known, answer: j.answer, lang: j.lang, sources: Array.isArray(j.sources) ? j.sources : [] } });
    } catch (e) {
      if (c.signal.aborted) return;
      setState({ kind: "error", question: text, message: e instanceof Error && !/fetch/i.test(e.message) ? e.message : "Network error: the Brain could not be reached." });
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void ask(q);
  };

  return (
    <section aria-label="Ask the Brain" className="flex flex-col gap-3">
      <form onSubmit={submit} className="flex items-center gap-2 rounded-full border border-(--k-border) bg-white py-1.5 pr-1.5 pl-5 focus-within:ring-2 focus-within:ring-(--k-text)/30">
        <label className="min-w-0 flex-1">
          <span className="sr-only">{props.contextLabel ? `Ask the Brain about ${props.contextLabel}` : "Ask the Brain"}</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={props.contextLabel ? `Ask the Brain about ${props.contextLabel}…` : "Ask the Brain anything about Paris and Lyon…"}
            className="w-full bg-transparent py-2 text-[16px] text-(--k-text) outline-none placeholder:text-(--k-muted)"
          />
        </label>
        <button
          type="submit"
          disabled={state.kind === "asking" || !q.trim()}
          className="h-[40px] shrink-0 rounded-full bg-(--k-night) px-5 text-[15px] font-medium text-white outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-(--k-text)/40 disabled:opacity-40"
        >
          {state.kind === "asking" ? "Asking…" : "Ask"}
        </button>
      </form>

      {props.suggestions && props.suggestions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {props.suggestions.map((s) => (
            <button
              key={s}
              type="button"
              disabled={state.kind === "asking"}
              onClick={() => void ask(s)}
              className="rounded-full border border-(--k-border) bg-white px-3.5 py-1.5 text-[14px] text-(--k-text) outline-none transition-colors hover:bg-(--k-text)/[0.04] focus-visible:ring-2 focus-visible:ring-(--k-text)/40 disabled:opacity-40"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {state.kind === "asking" && <p role="status" className="text-(--k-muted)">Searching Paris and Lyon records…</p>}
      {state.kind === "error" && <p role="alert" className="text-(--k-danger)">{state.message}</p>}
      {state.kind === "answered" && (
        <div className="flex flex-col gap-3">
          {state.result.known ? (
            <p className="text-lg" lang={state.result.lang}>{state.result.answer}</p>
          ) : (
            <p className="text-lg" lang={state.result.answer ? state.result.lang : undefined}>{state.result.answer?.trim() || "I don't know: no source found."}</p>
          )}
          {state.result.sources.length > 0 && (
            <ul aria-label="Sources" className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {state.result.sources.map((s) => {
                const t = targetOf(s, props.role);
                const body = (
                  <span className="flex flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-2">
                      {(s.site === "paris" || s.site === "lyon") && <SiteBadge site={s.site} compact />}
                      <span>{TYPE_LABEL[s.type] ?? "Source"}</span>
                      {day(s.date) && <span>{day(s.date)}</span>}
                    </span>
                    <span className="font-medium">{titleOf(s)}</span>
                    {s.snippet && s.type !== "figure" && <span className="text-(--k-muted)">{s.snippet.length > 140 ? `${s.snippet.slice(0, 137)}…` : s.snippet}</span>}
                  </span>
                );
                return (
                  <li key={`${s.type}-${s.id}`} title={s.type === "figure" ? s.snippet ?? undefined : undefined}>
                    {t ? (
                      <a href={t.href} target={t.external ? "_blank" : undefined} rel={t.external ? "noreferrer" : undefined} className="block underline-offset-4 hover:underline">
                        {body}
                      </a>
                    ) : (
                      body
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

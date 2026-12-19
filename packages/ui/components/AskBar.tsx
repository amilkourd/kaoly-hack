"use client";
import type { FormEvent } from "react";
import { IconArrowRight, IconCheck, IconInvoice, IconJob, IconPhone, IconSearch, IconTrend, IconVideo } from "../icons";
import { cx } from "./cx";

export type AskStatus = "idle" | "loading" | "answered" | "unknown" | "error";

export type AskSource = {
  id: string;
  /** intervention | report | call | field_media | decision | figure — choisit seulement l'icône. */
  type?: string;
  title: string;
  /** Date ISO (affichée « 2 Dec 2026 ») ou texte déjà mis en forme. */
  date?: string | null;
  site?: string | null;
  snippet?: string | null;
  /** Vidéo terrain : affichée en vignette lisible. */
  mediaUrl?: string | null;
  /** Lien vers l'écran ou la fiche d'origine. */
  href?: string | null;
};

export type AskBarProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (question: string) => void;
  status: AskStatus;
  answer?: string | null;
  sources?: AskSource[];
  /** Questions suggérées : un clic remplit le champ et envoie. */
  suggestions?: string[];
  /** Couverture de l'index : N textes indexés sur M. Une ligne discrète. */
  coverage?: { indexed: number; total: number } | null;
  placeholder?: string;
  /** Message d'erreur précis, si l'appelant en a un. */
  error?: string | null;
  onSourceSelect?: (source: AskSource) => void;
  className?: string;
};

const ICONS: Record<string, typeof IconJob> = { intervention: IconJob, report: IconInvoice, call: IconPhone, field_media: IconVideo, decision: IconCheck, figure: IconTrend };

const fmtDate = (d?: string | null) => {
  if (!d) return null;
  if (!/^\d{4}-\d{2}-\d{2}/.test(d)) return d;
  const t = new Date(d.length === 10 ? `${d}T00:00:00Z` : d);
  return Number.isNaN(t.getTime()) ? d : t.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
};
const fmtSite = (s?: string | null) => (!s ? null : s.toLowerCase() === "paris" ? "Paris" : s.toLowerCase() === "lyon" ? "Lyon" : s);

type FieldProps = Pick<AskBarProps, "value" | "onChange" | "onSubmit" | "placeholder" | "className"> & { loading?: boolean };

/** Le champ seul : la pilule de recherche blanche de R8 (loupe à gauche, envoi à droite). */
export function AskField({ value, onChange, onSubmit, placeholder = "Ask the Brain", loading, className }: FieldProps) {
  const q = value.trim();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (q && !loading) onSubmit(q);
  };
  return (
    <form onSubmit={submit} role="search" className={cx("flex h-[56px] min-w-0 shrink-0 items-center gap-3.5 rounded-full bg-(--k-glass) pr-2 pl-6 text-(--k-text) shadow-(--k-shadow)", className)}>
      <IconSearch size={21} className="shrink-0 text-(--k-text)" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        enterKeyHint="search"
        autoComplete="off"
        className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-(--k-text) outline-none placeholder:text-(--k-muted)"
      />
      <button
        type="submit"
        disabled={!q || loading}
        aria-label="Ask"
        className="flex size-[40px] shrink-0 items-center justify-center rounded-full text-(--k-text) outline-none transition-colors enabled:bg-(--k-rail) enabled:text-white focus-visible:ring-2 focus-visible:ring-(--k-text)/40 focus-visible:ring-offset-2 disabled:text-(--k-faint)"
      >
        <IconArrowRight size={19} />
      </button>
    </form>
  );
}

type AnswerProps = Pick<AskBarProps, "status" | "answer" | "sources" | "error" | "onSourceSelect" | "coverage" | "className">;

/** La réponse seule : en grand, puis les sources en cartes. Sans source (`unknown`), le composant le dit. */
export function AskAnswer({ status, answer, sources, error, onSourceSelect, coverage, className }: AnswerProps) {
  return (
    <div aria-live="polite" className={cx("flex min-w-0 flex-col gap-6 text-(--k-text)", className)}>
      {status === "loading" && <p className="animate-pulse text-[22px] leading-snug text-(--k-muted)">Searching…</p>}
      {status === "error" && <p role="alert" className="text-[19px] leading-snug text-(--k-danger)">{error || "The Brain did not answer. Try again."}</p>}
      {status === "unknown" && <p className="max-w-[60ch] text-[26px] leading-[1.3] font-medium tracking-[-0.01em] text-(--k-muted)">{answer || "I don't know: no source found."}</p>}
      {status === "answered" && (
        <>
          {answer && <p className="max-w-[62ch] font-display text-[26px] leading-[1.3] font-semibold tracking-[-0.015em] whitespace-pre-line">{answer}</p>}
          {!!sources?.length && (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {sources.map((s) => {
                const Icon = ICONS[s.type ?? ""] ?? IconJob;
                const meta = [fmtDate(s.date), fmtSite(s.site)].filter(Boolean).join(" · ");
                const titleCls = "min-w-0 truncate text-left text-[16px] leading-tight font-semibold outline-none";
                return (
                  <article key={s.id} className="flex min-w-0 flex-col gap-3 rounded-[24px] bg-(--k-surface) p-5">
                    {s.mediaUrl && <video src={s.mediaUrl} controls preload="metadata" playsInline className="aspect-video w-full rounded-[14px] bg-(--k-night) object-cover" />}
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-[36px] shrink-0 items-center justify-center rounded-full bg-(--k-glass) text-(--k-text)"><Icon size={18} /></span>
                      {s.href ? (
                        <a href={s.href} className={cx(titleCls, "underline-offset-4 hover:underline focus-visible:underline")}>{s.title}</a>
                      ) : onSourceSelect ? (
                        <button type="button" onClick={() => onSourceSelect(s)} className={cx(titleCls, "underline-offset-4 hover:underline focus-visible:underline")}>{s.title}</button>
                      ) : (
                        <span className={titleCls}>{s.title}</span>
                      )}
                    </div>
                    {s.snippet && <p className="line-clamp-3 text-[15px] leading-[1.45] text-(--k-muted)">{s.snippet}</p>}
                    {meta && <div className="mt-auto text-[14px] leading-none text-(--k-faint)">{meta}</div>}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
      {coverage && status !== "idle" && (
        <p className="text-[14px] leading-none text-(--k-faint) tabular-nums">
          {coverage.indexed.toLocaleString("en-GB")} of {coverage.total.toLocaleString("en-GB")} texts indexed
        </p>
      )}
    </div>
  );
}

/** Questions suggérées : petites pastilles à bordure fine, sur UNE ligne (défilement horizontal si elles débordent). */
export function AskSuggestions({ suggestions, onPick, className }: { suggestions: string[]; onPick: (question: string) => void; className?: string }) {
  if (!suggestions.length) return null;
  return (
    <div className={cx("-my-1 flex min-w-0 shrink-0 gap-2 overflow-x-auto py-1 [scrollbar-width:none]", className)}>
      {suggestions.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onPick(s)}
          className="h-[38px] shrink-0 rounded-full border border-(--k-border-strong) bg-white/50 px-4 text-[15px] whitespace-nowrap text-(--k-muted) outline-none transition-colors hover:bg-(--k-glass) hover:text-(--k-text) focus-visible:ring-2 focus-visible:ring-(--k-text)/40"
        >
          {s}
        </button>
      ))}
    </div>
  );
}

/**
 * « Ask the Brain » complet : le champ (pilule de R8), les questions suggérées en pastilles, la réponse en grand
 * et ses sources. Aucune donnée ni appel réseau ici : l'appelant fournit `status`, `answer`, `sources`.
 * Pour placer le champ et la réponse à deux endroits de l'écran, utiliser `AskField` et `AskAnswer`.
 */
export function AskBar({ value, onChange, onSubmit, status, answer, sources, suggestions, coverage, placeholder, error, onSourceSelect, className }: AskBarProps) {
  const showSuggestions = !!suggestions?.length && (status === "idle" || status === "unknown" || status === "error");
  return (
    <section aria-label="Ask the Brain" className={cx("flex min-w-0 flex-col gap-3", className)}>
      <AskField value={value} onChange={onChange} onSubmit={onSubmit} placeholder={placeholder} loading={status === "loading"} />
      {showSuggestions && <AskSuggestions suggestions={suggestions!} onPick={(s) => { onChange(s); onSubmit(s); }} />}
      {status !== "idle" && (
        <div className="rounded-[32px] bg-(--k-glass) p-7 shadow-(--k-shadow)">
          <AskAnswer status={status} answer={answer} sources={sources} error={error} onSourceSelect={onSourceSelect} coverage={coverage} />
        </div>
      )}
    </section>
  );
}

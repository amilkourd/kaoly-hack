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

/**
 * « Ask the Brain » : un grand champ, la réponse en grand, les sources en cartes.
 * Aucune donnée ni appel réseau ici : l'appelant fournit `status`, `answer`, `sources`.
 * Sans source suffisante (`status = "unknown"`), le composant le dit au lieu de répondre.
 */
export function AskBar({ value, onChange, onSubmit, status, answer, sources, suggestions, coverage, placeholder = "Ask the Brain", error, onSourceSelect, className }: AskBarProps) {
  const loading = status === "loading";
  const q = value.trim();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (q && !loading) onSubmit(q);
  };
  const showSuggestions = !!suggestions?.length && (status === "idle" || status === "unknown" || status === "error");

  return (
    <section aria-label="Ask the Brain" className={cx("flex min-w-0 flex-col gap-6 text-(--k-text)", className)}>
      <form onSubmit={submit} className="flex h-[64px] items-center gap-3 rounded-full border border-(--k-border-strong) bg-(--k-glass) pr-2 pl-6 shadow-(--k-shadow) transition-colors focus-within:border-(--k-text)">
        <IconSearch size={22} className="shrink-0 text-(--k-muted)" />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          enterKeyHint="search"
          autoComplete="off"
          className="h-full min-w-0 flex-1 bg-transparent text-[19px] text-(--k-text) outline-none placeholder:text-(--k-faint)"
        />
        <button
          type="submit"
          disabled={!q || loading}
          aria-label="Ask"
          className="flex size-[48px] shrink-0 items-center justify-center rounded-full bg-(--k-night) text-white outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-(--k-text)/50 focus-visible:ring-offset-2 disabled:opacity-25"
        >
          <IconArrowRight size={22} />
        </button>
      </form>

      {showSuggestions && (
        <div className="flex flex-wrap gap-2.5">
          {suggestions!.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => { onChange(s); onSubmit(s); }}
              className="h-[40px] max-w-full truncate rounded-full bg-(--k-surface2) px-4 text-[15px] font-medium text-(--k-text) outline-none transition-colors hover:bg-(--k-surface3) focus-visible:ring-2 focus-visible:ring-(--k-text)/40"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <div aria-live="polite" className="flex min-w-0 flex-col gap-6 empty:hidden">
        {loading && <p className="animate-pulse text-[22px] leading-snug text-(--k-muted)">Searching…</p>}
        {status === "error" && <p role="alert" className="text-[19px] leading-snug text-(--k-danger)">{error || "The Brain did not answer. Try again."}</p>}
        {status === "unknown" && <p className="max-w-[60ch] text-[26px] leading-[1.3] font-medium tracking-[-0.01em] text-(--k-muted)">{answer || "I don't know: no source found."}</p>}
        {status === "answered" && (
          <>
            {answer && <p className="max-w-[62ch] text-[26px] leading-[1.32] font-medium tracking-[-0.01em] whitespace-pre-line">{answer}</p>}
            {!!sources?.length && (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {sources.map((s) => {
                  const Icon = ICONS[s.type ?? ""] ?? IconJob;
                  const meta = [fmtDate(s.date), fmtSite(s.site)].filter(Boolean).join(" · ");
                  const titleCls = "min-w-0 truncate text-left text-[16px] leading-tight font-medium outline-none";
                  return (
                    <article key={s.id} className="flex min-w-0 flex-col gap-3 rounded-[20px] border border-(--k-border) bg-(--k-glass) p-5 shadow-(--k-shadow)">
                      {s.mediaUrl && <video src={s.mediaUrl} controls preload="metadata" playsInline className="aspect-video w-full rounded-[12px] bg-(--k-night) object-cover" />}
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-[30px] shrink-0 items-center justify-center rounded-[9px] bg-(--k-night) text-white"><Icon size={17} /></span>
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
      </div>

      {coverage && (
        <p className="text-[14px] leading-none text-(--k-faint) tabular-nums">
          {coverage.indexed.toLocaleString("en-GB")} of {coverage.total.toLocaleString("en-GB")} texts indexed
        </p>
      )}
    </section>
  );
}

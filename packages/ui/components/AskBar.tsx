"use client";
import type { FormEvent, ReactNode } from "react";
import { IconArrowRight, IconArrowUpRight, IconCheck, IconHeadset, IconInvoice, IconJob, IconKelvin, IconPlay, IconSearch, IconTrend, IconVideo } from "../icons";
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

const ICONS: Record<string, typeof IconJob> = { intervention: IconJob, report: IconInvoice, call: IconHeadset, field_media: IconVideo, decision: IconCheck, figure: IconTrend };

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

type AnswerProps = Pick<AskBarProps, "status" | "answer" | "sources" | "error" | "onSourceSelect" | "coverage" | "className"> & {
  /** Titre court de la réponse, en gras au-dessus du texte (facultatif). */
  title?: string | null;
  /** En-tête « Kelvin · AI assistant » (concept Brain). null : pas d'en-tête. */
  assistant?: { name: string; role?: string; icon?: ReactNode } | null;
};

const SOURCE_TONES: Record<string, { card: string; disc: string }> = {
  field_media: { card: "bg-[#fff7f4]", disc: "bg-(--k-peach) text-(--k-peach-ink)" },
  figure: { card: "border border-(--k-border) bg-(--k-glass)", disc: "bg-(--k-peach) text-(--k-peach-ink)" },
  call: { card: "border border-(--k-border) bg-(--k-glass)", disc: "bg-(--k-green-soft) text-(--k-green-ink)" },
  decision: { card: "border border-(--k-border) bg-(--k-glass)", disc: "bg-(--k-green-soft) text-(--k-green-ink)" },
};
const SOURCE_DEFAULT = { card: "border border-(--k-border) bg-(--k-glass)", disc: "bg-(--k-blue-soft) text-(--k-blue-ink)" };
const OPEN = "flex size-[38px] shrink-0 items-center justify-center rounded-full border border-(--k-border) bg-(--k-glass) text-(--k-text) outline-none transition-colors hover:bg-(--k-surface) focus-visible:ring-2 focus-visible:ring-(--k-text)/40";

/**
 * La réponse seule, comme la carte du concept Brain : en-tête de l'assistant, titre gras, le texte en grand, puis une rangée
 * de cartes de sources de même hauteur (vignette ronde de la vidéo ou icône dans un rond teinté, titre gras, date grise,
 * bouton ↗). L'extrait est en info-bulle. Sans source (`unknown`), le composant le dit.
 */
export function AskAnswer({ status, answer, sources, error, onSourceSelect, coverage, title, assistant, className }: AnswerProps) {
  return (
    <div aria-live="polite" className={cx("flex min-w-0 flex-col text-(--k-text)", className)}>
      {assistant && (
        <div className="mb-7 flex items-center gap-4">
          <span className="flex size-[58px] shrink-0 items-center justify-center rounded-full bg-(--k-blue-soft) text-(--k-blue-ink)">{assistant.icon ?? <IconKelvin size={26} />}</span>
          <span className="text-[17px] leading-[1.35] text-(--k-muted)">
            <span className="block text-[19px]">{assistant.name}</span>
            {assistant.role && <span className="block text-(--k-faint)">{assistant.role}</span>}
          </span>
        </div>
      )}
      {status === "loading" && <span role="status" aria-label="Searching" className="flex size-[58px] animate-pulse items-center justify-center rounded-full bg-(--k-blue-soft) text-(--k-blue-ink)"><IconSearch size={24} /></span>}
      {status === "error" && <p role="alert" className="text-[20px] leading-snug text-(--k-danger)">{error || "The Brain did not answer. Try again."}</p>}
      {status === "unknown" && <p className="max-w-[60ch] font-display text-[clamp(24px,2.3vw,32px)] leading-[1.25] font-bold tracking-[-0.015em] text-(--k-text)">{answer || "I don't know: no source found."}</p>}
      {status === "answered" && (
        <>
          {title && <h2 className="font-display text-[clamp(24px,2.3vw,34px)]! leading-[1.2] font-bold tracking-[-0.015em]">{title}</h2>}
          {answer && <p className={cx("max-w-[64ch] text-[clamp(19px,1.85vw,27px)] leading-[1.4] whitespace-pre-line text-(--k-text)", title && "mt-4")}>{answer}</p>}
          {!!sources?.length && (
            <div className="mt-9 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {sources.map((s) => {
                const Icon = ICONS[s.type ?? ""] ?? IconJob;
                const tone = SOURCE_TONES[s.type ?? ""] ?? SOURCE_DEFAULT;
                const meta = [fmtDate(s.date), fmtSite(s.site)].filter(Boolean).join(" · ");
                const link = s.href ?? s.mediaUrl ?? null;
                return (
                  <article key={s.id} title={s.snippet ?? undefined} className={cx("flex min-w-0 flex-col rounded-[24px] p-5", tone.card)}>
                    <div className="flex items-start justify-between gap-3">
                      {s.mediaUrl ? (
                        <span className="relative block size-[76px] shrink-0 overflow-hidden rounded-full bg-(--k-surface3)">
                          <video src={`${s.mediaUrl}#t=0.1`} preload="metadata" muted playsInline className="size-full object-cover" />
                          <span className="absolute top-1/2 left-1/2 flex size-[30px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-(--k-text)"><IconPlay size={14} /></span>
                        </span>
                      ) : (
                        <span className={cx("flex size-[76px] shrink-0 items-center justify-center rounded-full", tone.disc)}><Icon size={30} /></span>
                      )}
                      {link ? (
                        <a href={link} target={s.href ? undefined : "_blank"} rel="noreferrer" aria-label={`Open ${s.title}`} className={OPEN}><IconArrowUpRight size={18} /></a>
                      ) : onSourceSelect ? (
                        <button type="button" onClick={() => onSourceSelect(s)} aria-label={`Open ${s.title}`} className={OPEN}><IconArrowUpRight size={18} /></button>
                      ) : null}
                    </div>
                    <div className="mt-5 truncate font-display text-[19px] leading-tight font-semibold">{s.title}</div>
                    {meta && <div className="mt-2 truncate text-[16px] leading-none text-(--k-faint)">{meta}</div>}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
      {coverage && status !== "idle" && (
        <p title="Texts indexed by the Brain" className="mt-6 text-[14px] leading-none text-(--k-faint) tabular-nums">
          {coverage.indexed.toLocaleString("en-GB")} / {coverage.total.toLocaleString("en-GB")}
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

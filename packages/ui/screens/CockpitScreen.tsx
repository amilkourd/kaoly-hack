"use client";
/**
 * CockpitScreen — le Cockpit du dirigeant, à l'identique de `design/references/concepts/concept-cockpit.jpg`.
 *
 * De haut en bas : la pilule « Ask the Brain » et ses suggestions en pastilles ; deux cartes de site de même hauteur
 * (deux très gros chiffres séparés par un filet, bouton rond →, pastille noire s'il y a des alertes) ; puis une carte
 * large « Where the money goes » (le flux `MoneyFlow`) et une carte étroite avec UN gros chiffre.
 * Aucune donnée, aucun appel réseau : tout vient des props. À poser dans `ScreenShell active="cockpit"`.
 *
 * Tout est optionnel : un site sans `metrics` montre un état vide dessiné, `flow` absent → « No flow yet »,
 * `highlight` absent → la carte étroite disparaît, un site sans `href` ni `onOpen` n'a pas de bouton →. États vides : une icône seule ; aucune phrase d'explication dans l'écran.
 */
import type { ReactNode } from "react";
import { IconArrowRight, IconClose, IconCockpit, IconMoney, IconPin } from "../icons";
import { ArcGauge } from "../components/ArcGauge";
import { AskAnswer, AskField, AskSuggestions, type AskSource, type AskStatus } from "../components/AskBar";
import { MoneyFlow, type MoneyFlowLink, type MoneyFlowTone } from "../components/MoneyFlow";
import { cx } from "../components/cx";
import { useBoxSize } from "../components/mapGeo";
import { EmptyState } from "./ScreenShell";

export type CockpitMetric = {
  /** Deux ou trois mots (« Margin », « Days to invoice »). */
  label: string;
  /** Valeur déjà mise en forme (« 48 », « 3 ») ou nombre. null / absent (chargement, donnée manquante) : tiret. */
  value?: string | number | null;
  unit?: string;
  /** Précision en info-bulle (période, méthode de calcul). */
  hint?: string;
  /** 0..1 : affiché en jauge en arc au lieu du chiffre seul. */
  ratio?: number | null;
  /** 0..1 : barre horizontale comparée (ex. rapportée au site le plus lent) sous le chiffre. */
  bar?: number | null;
  /** Barres verticales comparées (une par site), la courante en noir ; valeurs en info-bulle. */
  compare?: { label: string; value: number; display: string; current?: boolean }[];
};

export type CockpitSite = {
  id: string;
  name: string;
  /** Deux chiffres affichés (les suivants sont ignorés). */
  metrics?: CockpitMetric[];
  /** Nombre d'alertes : pastille noire. 0 / absent : rien. */
  alerts?: number | null;
  href?: string;
};

export type CockpitFlow = {
  columns: string[][];
  links: MoneyFlowLink[];
  formatValue?: (v: number) => string;
  alerts?: string[];
  tones?: Record<string, MoneyFlowTone>;
};

export type CockpitHighlight = {
  title: string;
  value?: string | null;
  unit?: string;
  caption?: string;
  hint?: string;
  icon?: ReactNode;
  /** Barres empilées par motif (valeurs réelles), une icône par motif. */
  parts?: { label: string; value: number; display: string; icon?: ReactNode }[];
};

export type CockpitAsk = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (question: string) => void;
  status: AskStatus;
  answer?: string | null;
  sources?: AskSource[];
  suggestions?: string[];
  error?: string | null;
  onClose?: () => void;
  onSourceSelect?: (source: AskSource) => void;
};

export type CockpitScreenProps = {
  sites: CockpitSite[];
  onOpenSite?: (id: string) => void;
  flow?: CockpitFlow | null;
  flowTitle?: string;
  highlight?: CockpitHighlight | null;
  ask?: CockpitAsk;
  /** Sous les cartes : le détail que l'app veut garder (tables…). Facultatif. */
  children?: ReactNode;
  className?: string;
};

const CARD = "min-w-0 rounded-[32px] bg-(--k-glass) p-8 text-(--k-text) shadow-(--k-shadow)";
const ROUND = "flex size-[46px] shrink-0 items-center justify-center rounded-full border border-(--k-border) bg-(--k-glass) text-(--k-text) outline-none transition-colors hover:bg-(--k-surface) focus-visible:ring-2 focus-visible:ring-(--k-text)/40 focus-visible:ring-offset-2";
const DISC = "flex size-[40px] shrink-0 items-center justify-center rounded-full border border-(--k-border) bg-(--k-glass-strong) text-(--k-text)";

function SiteCard({ s, onOpen }: { s: CockpitSite; onOpen?: (id: string) => void }) {
  const metrics = (s.metrics ?? []).slice(0, 2);
  return (
    <section aria-label={s.name} className={cx(CARD, "flex flex-col")}>
      <header className="flex h-[46px] items-center gap-3">
        <span className={DISC}><IconPin size={20} /></span>
        <h2 className="min-w-0 flex-1 truncate text-[16px]! leading-none font-medium">{s.name}</h2>
        {!!s.alerts && <span role="img" aria-label={`${s.alerts} alert${s.alerts === 1 ? "" : "s"}`} title={`${s.alerts} alert${s.alerts === 1 ? "" : "s"}`} className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-(--k-rail) text-[14px] font-medium text-white tabular-nums">{s.alerts}</span>}
        {s.href ? (
          <a href={s.href} aria-label={`Open ${s.name}`} className={ROUND}><IconArrowRight size={19} /></a>
        ) : onOpen ? (
          <button type="button" onClick={() => onOpen(s.id)} aria-label={`Open ${s.name}`} className={ROUND}><IconArrowRight size={19} /></button>
        ) : null}
      </header>
      {metrics.length === 0 ? (
        <EmptyState icon={<IconCockpit size={28} />} label="No figures yet" className="min-h-[150px]!" />
      ) : (
        <div className="mt-2 grid min-h-0 flex-1 grid-cols-2 items-stretch">
          {metrics.map((m, i) => (
            <div key={m.label} title={m.hint} className={cx("flex min-w-0 flex-col items-center justify-end gap-3", i > 0 && "border-l border-(--k-border) pl-6")}>
              {m.ratio !== undefined ? (
                <ArcGauge value={m.ratio} display={m.value != null ? `${m.value}${m.unit ?? ""}` : null} label={m.label} size={210} />
              ) : m.compare?.length ? (
                <CompareBars items={m.compare} label={m.label} />
              ) : (
                <>
                  <div className="font-display text-[44px] leading-none font-light tracking-[-0.02em] tabular-nums">{m.value ?? "–"}{m.unit && m.value != null && <span className="ml-1 text-[18px] text-(--k-muted)">{m.unit}</span>}</div>
                  <div className="text-[13px] text-(--k-muted)">{m.label}</div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/** Barres verticales comparées, comme les barres d'énergie des références : la courante en noir, l'autre en gris. */
function CompareBars({ items, label }: { items: { label: string; value: number; display: string; current?: boolean }[]; label: string }) {
  const max = Math.max(...items.map((x) => x.value)) || 1;
  return (
    <div className="flex w-full flex-col items-center gap-3" role="img" aria-label={`${label}: ${items.map((x) => `${x.label} ${x.display}`).join(", ")}`}>
      <div className="flex h-[150px] items-end gap-5">
        {items.map((x) => (
          <div key={x.label} title={`${x.label}: ${x.display}`} className="flex h-full flex-col items-center justify-end gap-2">
            {x.current && <span className="text-[13px] font-light tabular-nums">{x.display}</span>}
            <div className={cx("w-[38px] rounded-[12px]", x.current ? "bg-[#111]" : "bg-[rgba(17,17,17,0.12)]")} style={{ height: `${Math.max(8, (x.value / max) * 112)}px` }} />
            <span className="text-[12px] text-(--k-muted)">{x.label}</span>
          </div>
        ))}
      </div>
      <span className="text-[13px] text-(--k-muted)">{label}</span>
    </div>
  );
}

/** Anneau à segments (valeurs réelles), le total fin au centre. */
function Ring({ parts, total, unit }: { parts: { label: string; value: number; display: string }[]; total: string; unit?: string }) {
  const sum = parts.reduce((t, p) => t + p.value, 0) || 1;
  const R = 62;
  const C = 2 * Math.PI * R;
  const gap = 6;
  const colors = ["#111", "#f3a77f"];
  let offset = 0;
  return (
    <div className="relative size-[168px]" role="img" aria-label={parts.map((p) => `${p.label} ${p.display}`).join(", ")}>
      <svg viewBox="0 0 168 168" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={84} cy={84} r={R} fill="none" stroke="rgba(17,17,17,0.08)" strokeWidth={12} />
        {parts.map((p, k) => {
          const len = Math.max(0, (p.value / sum) * C - gap);
          const el = <circle key={p.label} cx={84} cy={84} r={R} fill="none" stroke={colors[k % colors.length]} strokeWidth={12} strokeLinecap="round" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset}><title>{`${p.label}: ${p.display}`}</title></circle>;
          offset += (p.value / sum) * C;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="font-display text-[40px] leading-none font-light tracking-[-0.02em] tabular-nums">{total}{unit && <span className="ml-0.5 text-[18px] text-(--k-muted)">{unit}</span>}</span>
      </div>
    </div>
  );
}

export function CockpitScreen({ sites, onOpenSite, flow, flowTitle = "Where the money goes", highlight, ask, children, className }: CockpitScreenProps) {
  const asking = !!ask && ask.status !== "idle";
  const [flowRef, flowBox] = useBoxSize<HTMLDivElement>(8);
  return (
    <div className={cx("flex min-h-full flex-col gap-4 p-5 pl-0", className)}>
      {ask && (
        <div className="flex w-full max-w-[680px] flex-col gap-3">
          <AskField value={ask.value} onChange={ask.onChange} onSubmit={ask.onSubmit} loading={ask.status === "loading"} />
          {!asking && !!ask.suggestions?.length && <AskSuggestions suggestions={ask.suggestions} onPick={(q) => { ask.onChange(q); ask.onSubmit(q); }} />}
        </div>
      )}
      {asking && (
        <section aria-label="Answer" className={cx(CARD, "flex items-start gap-6")}>
          <AskAnswer status={ask!.status} answer={ask!.answer} sources={ask!.sources} error={ask!.error} onSourceSelect={ask!.onSourceSelect} className="flex-1" />
          {ask!.onClose && <button type="button" aria-label="Close" onClick={ask!.onClose} className={ROUND}><IconClose size={20} /></button>}
        </section>
      )}
      <div className="grid min-h-[600px] flex-1 grid-rows-2 gap-4">
        {sites.length > 0 && (
          <div className={cx("grid gap-4", sites.length > 1 && "md:grid-cols-2")}>
            {sites.map((s) => <SiteCard key={s.id} s={s} onOpen={onOpenSite} />)}
          </div>
        )}
        <div className={cx("grid min-h-0 gap-4", highlight && "lg:grid-cols-[minmax(0,3fr)_minmax(250px,1fr)]")}>
          <section aria-label={flowTitle} className={cx(CARD, "flex min-h-0 flex-col")}>
            <div className="flex items-center gap-3"><span className={DISC}><IconMoney size={20} /></span><h2 className="text-[16px]! leading-none font-medium">{flowTitle}</h2></div>
            <div ref={flowRef} className="mt-6 min-h-0 flex-1">
              {flow && flow.links.length > 0 ? (
                flowBox && <MoneyFlow bare columns={flow.columns} links={flow.links} formatValue={flow.formatValue} alerts={flow.alerts} tones={flow.tones} height={Math.max(160, flowBox.h - 8)} />
              ) : (
                <EmptyState icon={<IconMoney size={28} />} label="No flow yet" tone="peach" />
              )}
            </div>
          </section>
          {highlight && (
            <section aria-label={highlight.title} title={highlight.hint} className="flex min-w-0 flex-col rounded-[32px] bg-(--k-peach) p-7 text-(--k-text) shadow-(--k-shadow)">
              <div className="flex items-center gap-3">
                {highlight.icon && <span className={DISC}>{highlight.icon}</span>}
                <h2 className="text-[16px]! leading-none font-medium">{highlight.title}</h2>
              </div>
              <div className="flex flex-1 flex-col items-center justify-center gap-5 pt-4">
                {highlight.parts?.length ? (
                  <>
                    <Ring parts={highlight.parts} total={highlight.value ?? "–"} unit={highlight.unit} />
                    <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-[13px] text-(--k-muted)">
                      {highlight.parts.map((p, k) => (
                        <span key={p.label} title={`${p.label}: ${p.display}`} className="flex items-center gap-2"><span aria-hidden className={cx("size-[10px] rounded-full", k % 2 ? "bg-[#f3a77f]" : "bg-[#111]")} />{p.label}</span>
                      ))}
                    </div>
                  </>
                ) : (
                  <span className="font-display text-[44px] leading-none font-light tabular-nums">{highlight.value ?? "–"}{highlight.unit && <span className="ml-1 text-[18px] text-(--k-muted)">{highlight.unit}</span>}</span>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}

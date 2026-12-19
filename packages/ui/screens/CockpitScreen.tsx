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
const BIG = "font-display text-[clamp(44px,5.2vw,78px)] leading-[0.95] font-bold tracking-[-0.035em] tabular-nums";

function SiteCard({ s, onOpen }: { s: CockpitSite; onOpen?: (id: string) => void }) {
  const metrics = (s.metrics ?? []).slice(0, 2);
  return (
    <section aria-label={s.name} className={cx(CARD, "flex flex-col")}>
      <header className="flex h-[46px] items-center gap-3">
        <span className={DISC}><IconPin size={20} /></span>
        <h2 className="min-w-0 flex-1 truncate font-display text-[26px]! leading-none font-bold tracking-[-0.02em]">{s.name}</h2>
        {!!s.alerts && <span role="img" aria-label={`${s.alerts} alert${s.alerts === 1 ? "" : "s"}`} title={`${s.alerts} alert${s.alerts === 1 ? "" : "s"}`} className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-(--k-rail) text-[14px] font-semibold text-white tabular-nums">{s.alerts}</span>}
        {s.href ? (
          <a href={s.href} aria-label={`Open ${s.name}`} className={ROUND}><IconArrowRight size={19} /></a>
        ) : onOpen ? (
          <button type="button" onClick={() => onOpen(s.id)} aria-label={`Open ${s.name}`} className={ROUND}><IconArrowRight size={19} /></button>
        ) : null}
      </header>
      {metrics.length === 0 ? (
        <EmptyState icon={<IconCockpit size={28} />} label="No figures yet" className="min-h-[150px]!" />
      ) : (
        <div className="mt-4 grid flex-1 grid-cols-2 items-center">
          {metrics.map((m, i) => (
            <div key={m.label} title={m.hint} className={cx("flex min-w-0 flex-col justify-center gap-4", i > 0 && "border-l border-(--k-border) pl-8")}>
              {m.ratio !== undefined ? (
                <ArcGauge value={m.ratio} display={m.value != null ? `${m.value}${m.unit ?? ""}` : null} label={m.label} size={190} tone="green" className="mx-auto" />
              ) : (
                <>
                  <div className="truncate text-[17px] leading-none text-(--k-muted)">{m.label}</div>
                  <div className={BIG}>
                    {m.value ?? "–"}
                    {m.unit && m.value != null && <span className="ml-[0.18em] text-[0.45em] font-semibold text-(--k-muted)">{m.unit}</span>}
                  </div>
                  {typeof m.bar === "number" && (
                    <div className="h-[14px] w-full overflow-hidden rounded-full bg-(--k-surface2)" aria-hidden>
                      <div className="h-full rounded-full bg-(--k-peach-strong)" style={{ width: `${Math.max(4, Math.min(100, m.bar * 100))}%` }} />
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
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
            <div className="flex items-center gap-3"><span className={DISC}><IconMoney size={20} /></span><h2 className="font-display text-[24px]! leading-none font-bold tracking-[-0.015em]">{flowTitle}</h2></div>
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
                <h2 className="font-display text-[24px]! leading-none font-bold tracking-[-0.015em]">{highlight.title}</h2>
              </div>
              <div className="mt-5 flex flex-wrap items-baseline gap-x-2">
                <span className="font-display text-[56px] leading-[0.95] font-bold tracking-[-0.035em] tabular-nums">{highlight.value ?? "–"}</span>
                {highlight.unit && highlight.value != null && <span className="font-display text-[26px] font-semibold text-(--k-muted)">{highlight.unit}</span>}
                {highlight.caption && <span className="text-[15px] text-(--k-muted)">{highlight.caption}</span>}
              </div>
              {!!highlight.parts?.length && (() => {
                const total = highlight.parts!.reduce((t, p) => t + p.value, 0) || 1;
                const shades = ["bg-[#f3a77f]", "bg-[#f8cdb3]", "bg-[#fbe3d5]"];
                return (
                  <div className="mt-auto flex flex-col gap-3 pt-5">
                    <div className="flex h-[16px] w-full gap-1 overflow-hidden rounded-full" aria-hidden>
                      {highlight.parts!.map((p, k) => <div key={p.label} className={cx("h-full rounded-full", shades[k % shades.length])} style={{ width: `${(p.value / total) * 100}%` }} />)}
                    </div>
                    {highlight.parts!.map((p, k) => (
                      <div key={p.label} className="flex items-center gap-3 text-[15px]">
                        <span className={cx("flex size-[30px] shrink-0 items-center justify-center rounded-full text-(--k-text)", shades[k % shades.length])}>{p.icon}</span>
                        <span className="min-w-0 flex-1 truncate text-(--k-muted)">{p.label}</span>
                        <span className="font-semibold tabular-nums">{p.display}</span>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </section>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}

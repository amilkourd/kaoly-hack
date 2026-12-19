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
import { IconArrowRight, IconClose, IconCockpit, IconMoney } from "../icons";
import { ArcGauge } from "../components/ArcGauge";
import { AskAnswer, AskField, type AskSource, type AskStatus } from "../components/AskBar";
import { BIG_FIGURE, CARD_LABEL, CARD_TITLE, GLASS_CARD, GLASS_ROUND, GLASS_TILE } from "../components/glass";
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

const ROUND = cx(GLASS_ROUND, "size-[34px]!");

/** Colonne A de la référence (carte « Thermostat ») : un site, sa marge en jauge circulaire graduée. */
function SiteCard({ s, onOpen, className }: { s: CockpitSite; onOpen?: (id: string) => void; className?: string }) {
  const m = (s.metrics ?? []).find((x) => x.ratio !== undefined) ?? (s.metrics ?? [])[0];
  return (
    <section aria-label={s.name} className={cx(GLASS_CARD, "flex min-h-0 flex-col overflow-hidden max-lg:min-h-[240px]", className)}>
      <header className="flex h-[34px] items-center gap-2.5">
        <h2 className={cx(CARD_TITLE, "min-w-0 flex-1 truncate")}>{s.name}</h2>
        {!!s.alerts && <span role="img" aria-label={`${s.alerts} alert${s.alerts === 1 ? "" : "s"}`} title={`${s.alerts} alert${s.alerts === 1 ? "" : "s"}`} className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-[#111] text-[12px] font-medium text-white tabular-nums">{s.alerts}</span>}
        {s.href ? (
          <a href={s.href} aria-label={`Open ${s.name}`} className={ROUND}><IconArrowRight size={16} /></a>
        ) : onOpen ? (
          <button type="button" onClick={() => onOpen(s.id)} aria-label={`Open ${s.name}`} className={ROUND}><IconArrowRight size={16} /></button>
        ) : null}
      </header>
      <div title={m?.hint} className="flex min-h-0 flex-1 flex-col items-center justify-center pt-1">
        {!m ? (
          <EmptyState icon={<IconCockpit size={24} />} label="No figures yet" className="min-h-[120px]!" />
        ) : m.ratio !== undefined ? (
          <ArcGauge fluid sweep={270} value={m.ratio} display={m.value != null ? `${m.value}${m.unit ?? ""}` : null} label={m.label} />
        ) : (
          <>
            <div className={BIG_FIGURE}>{m.value ?? "–"}{m.unit && m.value != null && <span className="ml-1 text-[16px] text-[rgba(17,17,17,0.6)]">{m.unit}</span>}</div>
            <div className={cx(CARD_LABEL, "mt-2")}>{m.label}</div>
          </>
        )}
      </div>
    </section>
  );
}

/** Barres verticales comparées, comme les barres d'énergie des références : la courante en noir, l'autre en gris. */
function CompareBars({ items, label }: { items: { label: string; value: number; display: string; current?: boolean }[]; label: string }) {
  const max = Math.max(...items.map((x) => x.value)) || 1;
  const top = items.reduce((a, x) => (x.value > a.value ? x : a), items[0]);
  return (
    <div className="flex h-full min-h-0 w-full items-stretch justify-center gap-4 max-lg:min-h-[150px]" role="img" aria-label={`${label}: ${items.map((x) => `${x.label} ${x.display}`).join(", ")}`}>
      {items.map((x) => {
        const on = x === top;
        const pct = Math.max(8, (x.value / max) * 100);
        return (
          <div key={x.label} title={`${x.label}: ${x.display}`} className="flex min-w-0 max-w-[124px] flex-1 flex-col items-center gap-2">
            <div className="relative min-h-0 w-full flex-1 rounded-[16px] bg-[rgba(17,17,17,0.05)]">
              <span className={cx("absolute left-1/2 -translate-x-1/2 rounded-[8px] px-2 py-1 text-[12px] leading-none whitespace-nowrap tabular-nums", on ? (pct > 78 ? "z-10 bg-white text-[#111]" : "bg-[#111] text-white") : "bg-white/80 text-[#111]")} style={pct > 78 ? { top: 8 } : { bottom: `calc(${pct}% + 6px)` }}>{x.display}</span>
              <div className={cx("absolute inset-x-0 bottom-0 rounded-[16px]", on ? "bg-[#111]" : "bg-[rgba(17,17,17,0.12)]")} style={{ height: `${pct}%` }} />
            </div>
            <span className="text-[12px] leading-none text-[rgba(17,17,17,0.6)]">{x.label}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Anneau à segments (valeurs réelles), le total fin au centre. */
function Ring({ parts, total, unit }: { parts: { label: string; value: number; display: string }[]; total: string; unit?: string }) {
  const sum = parts.reduce((t, p) => t + p.value, 0) || 1;
  const R = 70;
  const C = 2 * Math.PI * R;
  const gap = 5;
  const colors = ["#111", "#f3a77f"];
  let offset = 0;
  return (
    <div className="relative min-h-0 w-full flex-1" role="img" aria-label={parts.map((p) => `${p.label} ${p.display}`).join(", ")}>
      <svg viewBox="0 0 168 168" preserveAspectRatio="xMidYMid meet" className="absolute inset-0 size-full" aria-hidden>
        <g transform="rotate(-90 84 84)">
          <circle cx={84} cy={84} r={R} fill="none" stroke="rgba(17,17,17,0.08)" strokeWidth={9} />
          {parts.map((p, k) => {
            const len = Math.max(0, (p.value / sum) * C - gap);
            const el = <circle key={p.label} cx={84} cy={84} r={R} fill="none" stroke={colors[k % colors.length]} strokeWidth={9} strokeLinecap="round" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset}><title>{`${p.label}: ${p.display}`}</title></circle>;
            offset += (p.value / sum) * C;
            return el;
          })}
        </g>
        <text x={84} y={92} textAnchor="middle" fontSize={25} fontWeight={300} fill="#111" letterSpacing="-0.02em">{total}{unit && <tspan fontSize={12} fill="rgba(17,17,17,0.6)" dx={2}>{unit}</tspan>}</text>
      </svg>
    </div>
  );
}

export function CockpitScreen({ sites, onOpenSite, flow, flowTitle = "Where the money goes", highlight, ask, children, className }: CockpitScreenProps) {
  const asking = !!ask && ask.status !== "idle";
  const [flowRef, flowBox] = useBoxSize<HTMLDivElement>(8);
  const compare = sites.flatMap((x) => x.metrics ?? []).find((m) => m.compare?.length);
  const two = sites.slice(0, 2);
  return (
    <div className={cx("flex flex-col gap-4 lg:h-full", className)}>
      {asking && (
        <section aria-label="Answer" className={cx(GLASS_CARD, "flex items-start gap-4")}>
          <AskAnswer status={ask!.status} answer={ask!.answer} sources={ask!.sources} error={ask!.error} onSourceSelect={ask!.onSourceSelect} className="flex-1" />
          {ask!.onClose && <button type="button" aria-label="Close" onClick={ask!.onClose} className={ROUND}><IconClose size={16} /></button>}
        </section>
      )}
      {/* Grille de la référence : trois colonnes 226 / 322 / 268, deux rangées de même hauteur, écart 16. */}
      <div className={cx("grid gap-4 lg:grid-cols-[1fr_1.42fr_1.19fr] lg:grid-rows-[repeat(2,minmax(0,1fr))]", children ? "lg:h-full lg:shrink-0" : "lg:min-h-0 lg:flex-1")}>
        {two.map((s, i) => <SiteCard key={s.id} s={s} onOpen={onOpenSite} className={cx("lg:col-start-1", i === 0 ? "lg:row-start-1" : "lg:row-start-2")} />)}

        <section aria-label={flowTitle} className={cx(GLASS_CARD, "flex min-h-0 flex-col overflow-hidden max-lg:min-h-[260px] lg:col-start-2 lg:row-start-1", !compare && "lg:row-span-2")}>
          <h2 className={cx(CARD_TITLE, "flex h-[34px] items-center")}>{flowTitle}</h2>
          <div ref={flowRef} className="relative mt-1 min-h-0 flex-1">
            <div className="absolute inset-0 overflow-hidden">
              {flow && flow.links.length > 0 ? (
                flowBox && <MoneyFlow bare columns={flow.columns} links={flow.links} formatValue={flow.formatValue} alerts={flow.alerts} tones={flow.tones} height={Math.max(120, flowBox.h)} />
              ) : (
                <EmptyState icon={<IconMoney size={24} />} label="No flow yet" tone="peach" className="min-h-0! h-full" />
              )}
            </div>
          </div>
        </section>

        {compare && (
          <section aria-label={compare.label} className={cx(GLASS_CARD, "flex min-h-0 flex-col overflow-hidden max-lg:min-h-[240px] lg:col-start-2 lg:row-start-2")}>
            <h2 className={cx(CARD_TITLE, "flex h-[34px] items-center")}>{compare.label}</h2>
            <div className="min-h-0 flex-1 pt-1"><CompareBars items={compare.compare!} label={compare.label} /></div>
          </section>
        )}

        <div className="flex min-h-0 flex-col gap-4 lg:col-start-3 lg:row-span-2 lg:row-start-1">
          {ask && (
            <div className="flex shrink-0 flex-col gap-2">
              <AskField value={ask.value} onChange={ask.onChange} onSubmit={ask.onSubmit} loading={ask.status === "loading"} className="h-[46px]! border border-white/80 bg-white/[0.55]! pl-5! shadow-none! [&_input]:text-[14px]!" />
            </div>
          )}
          {highlight && (
            <section aria-label={highlight.title} title={highlight.hint} className={cx(GLASS_CARD, "flex min-h-0 flex-1 flex-col overflow-hidden from-[rgba(252,239,231,0.78)]! to-[rgba(252,239,231,0.46)]! max-lg:min-h-[380px]")}>
              <h2 className={cx(CARD_TITLE, "flex h-[34px] items-center")}>{highlight.title}</h2>
              <div className="flex min-h-[80px] flex-1 flex-col items-center justify-center py-3">
                {highlight.parts?.length ? (
                  <Ring parts={highlight.parts} total={highlight.value ?? "–"} unit={highlight.unit} />
                ) : (
                  <span className={BIG_FIGURE}>{highlight.value ?? "–"}{highlight.unit && <span className="ml-1 text-[16px] text-[rgba(17,17,17,0.6)]">{highlight.unit}</span>}</span>
                )}
              </div>
              {!!highlight.parts?.length && (
                <div className="grid grid-cols-2 gap-2.5">
                  {highlight.parts.map((p, k) => (
                    <div key={p.label} title={`${p.label}: ${p.display}`} className={cx(GLASS_TILE, "flex flex-col gap-2.5")}>
                      <span className="flex items-center justify-between text-[#111]">{p.icon ?? <span />}<span aria-hidden className={cx("size-[9px] rounded-full", k % 2 ? "bg-[#f3a77f]" : "bg-[#111]")} /></span>
                      <span className="text-[17px] leading-none tabular-nums">{p.display}</span>
                      <span className={cx(CARD_LABEL, "truncate")}>{p.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
      {children}
    </div>
  );
}

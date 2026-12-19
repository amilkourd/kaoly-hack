"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { cx } from "./cx";

export type MoneyFlowLink = { source: string; target: string; value: number; /** Montant estimé : ruban hachuré. */ estimated?: boolean };
export type MoneyFlowTone = "green" | "peach" | "pale" | "blue" | "grey";

export type MoneyFlowProps = {
  /** Colonnes de nœuds, de gauche à droite (ex. [["Paris","Lyon"], ["Collected","Overdue","Not invoiced"]]). */
  columns: string[][];
  links: MoneyFlowLink[];
  formatValue?: (v: number) => string;
  /** Hauteur du graphique. */
  height?: number;
  className?: string;
  /** Ancienne prop (grand total) : n'est plus affichée, gardée pour compatibilité. */
  totalLabel?: string;
  /** Nœuds d'arrivée à signaler : l'argent en retard ou perdu. Ils prennent la teinte pêche soutenue. */
  alerts?: string[];
  /** Teinte d'un nœud d'arrivée (pastille et rubans). Par défaut : vert pour le premier, puis pêche pâle, bleu, gris. */
  tones?: Record<string, MoneyFlowTone>;
  /** Titre dans la carte (« Where the money goes »). */
  title?: string;
  /** true : pas de carte blanche autour (le parent fournit la carte). */
  bare?: boolean;
};

const fmtEur = (v: number) => `€${Math.round(v).toLocaleString("en-GB")}`;
const TONES: Record<MoneyFlowTone, { ribbon: string; dot: string }> = {
  green: { ribbon: "rgba(191,227,168,0.7)", dot: "#bfe3a8" },
  peach: { ribbon: "rgba(249,196,160,0.7)", dot: "#f9c4a0" },
  pale: { ribbon: "rgba(251,217,206,0.8)", dot: "#fbd5c8" },
  blue: { ribbon: "rgba(188,216,242,0.7)", dot: "#bcd8f2" },
  grey: { ribbon: "#e9ecf0", dot: "#cfd4da" },
};
const CYCLE: MoneyFlowTone[] = ["green", "pale", "blue", "grey"];

type Hover = { kind: "link"; i: number } | { kind: "node"; name: string } | null;

/**
 * Où va l'argent — le flux du concept Cockpit : départs en pilules à gauche, rubans larges et pâles (pêche, vert),
 * arrivées en pilules à pastille de couleur à droite. Peu de libellés ; les montants des rubans sont en info-bulle.
 * Aucune donnée intégrée : `columns` et `links` viennent de l'appelant.
 */
export function MoneyFlow({ columns, links, formatValue = fmtEur, height = 300, className, alerts, tones, title, bare }: MoneyFlowProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<Hover>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    setWidth(Math.round(el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);

  const layout = useMemo(() => {
    const cols = columns.filter((c) => c.length > 0);
    if (!width || links.length === 0 || cols.length === 0) return null;
    const H = height;
    const compact = width < 640;
    const n = cols.length;
    const last = n - 1;
    const pillW = (c: number) => (c === last ? (compact ? 150 : 232) : c === 0 ? (compact ? 92 : 124) : compact ? 104 : 150);
    const colX = (c: number) => (n === 1 ? 0 : (c * (width - pillW(last))) / last);
    const out = new Map<string, number>();
    const inn = new Map<string, number>();
    for (const l of links) {
      out.set(l.source, (out.get(l.source) ?? 0) + l.value);
      inn.set(l.target, (inn.get(l.target) ?? 0) + l.value);
    }
    const valueOf = (name: string) => Math.max(out.get(name) ?? 0, inn.get(name) ?? 0);
    const alertSet = new Set(alerts ?? []);
    let cycle = 0;
    const toneOf = new Map<string, MoneyFlowTone>();
    cols[last].forEach((name) => toneOf.set(name, tones?.[name] ?? (alertSet.has(name) ? "peach" : CYCLE[cycle++ % CYCLE.length])));

    type Node = { name: string; col: number; row: number; x: number; y: number; w: number; h: number; value: number; band: number; outY: number; inY: number };
    const nodes = new Map<string, Node>();
    const pillH: number[] = [];
    cols.forEach((col, c) => {
      const m = col.length;
      const h = Math.max(30, Math.min(58, (H - 10 * (m - 1)) / m));
      pillH[c] = h;
      const gap = m > 1 ? Math.min(44, (H - m * h) / (m - 1)) : 0;
      const top = (H - (m * h + (m - 1) * gap)) / 2;
      col.forEach((name, r) => nodes.set(name, { name, col: c, row: r, x: colX(c), y: top + r * (h + gap), w: pillW(c), h, value: valueOf(name), band: 0, outY: 0, inY: 0 }));
    });
    const k = Math.min(...cols.map((col, c) => (pillH[c] - 2) / Math.max(1e-9, ...col.map(valueOf))));
    for (const node of nodes.values()) {
      node.band = Math.max(3, node.value * k);
      node.outY = node.inY = node.y + node.h / 2 - node.band / 2;
    }
    const order = (name: string) => (nodes.get(name)?.col ?? 0) * 1000 + (nodes.get(name)?.row ?? 0);
    const bySource = [...links.keys()].sort((a, b) => order(links[a].target) - order(links[b].target));
    const byTarget = [...links.keys()].sort((a, b) => order(links[a].source) - order(links[b].source));
    const y0 = new Map<number, number>();
    const y1 = new Map<number, number>();
    for (const i of bySource) { const s = nodes.get(links[i].source); if (s) { y0.set(i, s.outY); s.outY += links[i].value * k; } }
    for (const i of byTarget) { const t = nodes.get(links[i].target); if (t) { y1.set(i, t.inY); t.inY += links[i].value * k; } }
    const ribbons = links.map((l, i) => {
      const s = nodes.get(l.source);
      const t = nodes.get(l.target);
      if (!s || !t) return null;
      const h = Math.max(8, l.value * k);
      const a = y0.get(i) ?? s.y;
      const b = y1.get(i) ?? t.y;
      const x0 = s.x + s.w - 6;
      const x1 = t.x + 6;
      const mid = (x0 + x1) / 2;
      const tone = toneOf.get(l.target) ?? toneOf.get(l.source) ?? "blue";
      return { i, l, tone, d: `M${x0},${a} C${mid},${a} ${mid},${b} ${x1},${b} L${x1},${b + h} C${mid},${b + h} ${mid},${a + h} ${x0},${a + h} Z` };
    });
    return { H, last, compact, nodes: [...nodes.values()], ribbons, toneOf };
  }, [columns, links, width, height, alerts, tones]);

  const touches = (l: MoneyFlowLink) => hover?.kind === "node" && (l.source === hover.name || l.target === hover.name);

  return (
    <div className={cx("min-w-0 text-(--k-text)", !bare && "rounded-[32px] bg-(--k-glass) p-8 shadow-(--k-shadow)", className)}>
      {title && <h2 className="mb-7 font-display text-[26px]! leading-none font-medium tracking-[-0.015em]">{title}</h2>}
      {links.length === 0 ? (
        <div role="img" aria-label="No flow" style={{ height }} />
      ) : (
        <div ref={wrap} className="relative" style={{ height }}>
          {layout && (
            <>
              <svg width={width} height={layout.H} className="absolute inset-0 block" role="img" aria-label="Money flow">
                <defs>
                  <pattern id="k-flow-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <rect width="4" height="7" fill="#fff" />
                  </pattern>
                  <mask id="k-flow-hatch-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={layout.H}>
                    <rect width={width} height={layout.H} fill="url(#k-flow-hatch)" />
                  </mask>
                </defs>
                {layout.ribbons.map((r) => {
                  if (!r) return null;
                  const on = hover === null ? null : (hover.kind === "link" && hover.i === r.i) || touches(r.l);
                  return (
                    <path
                      key={r.i}
                      d={r.d}
                      fill={TONES[r.tone].ribbon}
                      opacity={on === null ? 1 : on ? 1 : 0.28}
                      mask={r.l.estimated ? "url(#k-flow-hatch-mask)" : undefined}
                      style={{ mixBlendMode: "multiply" }}
                      className="transition-opacity duration-150"
                      onMouseEnter={() => setHover({ kind: "link", i: r.i })}
                      onMouseLeave={() => setHover(null)}
                    >
                      <title>{`${r.l.source} → ${r.l.target}: ${formatValue(r.l.value)}${r.l.estimated ? " (estimated)" : ""}`}</title>
                    </path>
                  );
                })}
              </svg>
              {layout.nodes.map((n) => {
                const isLast = n.col === layout.last && layout.last > 0;
                const tone = layout.toneOf.get(n.name);
                return (
                  <div
                    key={n.name}
                    tabIndex={0}
                    title={`${n.name}: ${formatValue(n.value)}`}
                    aria-label={`${n.name}: ${formatValue(n.value)}`}
                    onMouseEnter={() => setHover({ kind: "node", name: n.name })}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover({ kind: "node", name: n.name })}
                    onBlur={() => setHover(null)}
                    className={cx(
                      "absolute flex items-center gap-3 border border-(--k-border) bg-(--k-glass) leading-none outline-none focus-visible:ring-2 focus-visible:ring-(--k-text)/40",
                      n.h >= 44 ? "rounded-[18px] text-[15px]" : "rounded-[14px] text-[14px]",
                      isLast ? "pr-4 pl-4" : "justify-center px-3",
                    )}
                    style={{ left: n.x, top: n.y, width: n.w, height: n.h }}
                  >
                    {isLast && tone && <span aria-hidden className="size-[18px] shrink-0 rounded-full" style={{ background: TONES[tone].dot }} />}
                    <span className="min-w-0 truncate">{n.name}</span>
                    {isLast && !layout.compact && <span className="ml-auto shrink-0 pl-2 text-[13px] font-light text-(--k-muted) tabular-nums">{formatValue(n.value)}</span>}
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}
    </div>
  );
}

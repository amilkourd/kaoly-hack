"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { cx } from "./cx";

export type MoneyFlowLink = { source: string; target: string; value: number; /** Montant estimé : ruban hachuré. */ estimated?: boolean };

export type MoneyFlowProps = {
  /** Colonnes de nœuds, de gauche à droite (ex. [["Paris","Lyon"], ["Service calls",…], ["Collected","Overdue"]]). */
  columns: string[][];
  links: MoneyFlowLink[];
  formatValue?: (v: number) => string;
  /** Hauteur du graphique, sans l'en-tête. */
  height?: number;
  className?: string;
  /** Libellé du grand chiffre (somme de la première colonne). */
  totalLabel?: string;
  /** Nœuds à signaler en rouge : l'argent perdu ou en retard (ex. impayés échus). */
  alerts?: string[];
};

const fmtEur = (v: number) => `€${Math.round(v).toLocaleString("en-GB")}`;
const NODE_W = 6;
const GAP = 18;
const PAD_Y = 10;

type Hover = { kind: "link"; i: number } | { kind: "node"; name: string } | null;

/**
 * Où va l'argent — Sankey (structure de R5 : sources → postes → issues), transposé sur blanc :
 * un grand total, des rubans d'un seul accent, le rouge réservé à l'argent qui fuit, peu de libellés
 * (les petits postes ne sont nommés qu'au survol). Aucune donnée intégrée.
 */
export function MoneyFlow({ columns, links, formatValue = fmtEur, height = 360, className, totalLabel = "Total", alerts }: MoneyFlowProps) {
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
    if (!width || links.length === 0) return null;
    const H = height;
    const compact = width < 720;
    const left = compact ? 92 : 132;
    const right = compact ? 132 : 232;
    const colCount = columns.length;
    const colX = (c: number) => left + (c * (width - left - right - NODE_W)) / Math.max(1, colCount - 1);
    const colOf = new Map<string, number>();
    const rowOf = new Map<string, number>();
    columns.forEach((col, c) => col.forEach((n, r) => { colOf.set(n, c); rowOf.set(n, r); }));
    const out = new Map<string, number>();
    const inn = new Map<string, number>();
    for (const l of links) {
      out.set(l.source, (out.get(l.source) ?? 0) + l.value);
      inn.set(l.target, (inn.get(l.target) ?? 0) + l.value);
    }
    const valueOf = (n: string) => Math.max(out.get(n) ?? 0, inn.get(n) ?? 0);
    const k = Math.min(
      ...columns.filter((col) => col.length > 0).map((col) => (H - 2 * PAD_Y - GAP * (col.length - 1)) / Math.max(1, col.reduce((s, n) => s + valueOf(n), 0))),
    );
    type Node = { name: string; x: number; y: number; h: number; col: number; value: number; outY: number; inY: number };
    const nodes = new Map<string, Node>();
    columns.forEach((col, c) => {
      let y = PAD_Y;
      col.forEach((n) => {
        const h = Math.max(3, valueOf(n) * k);
        nodes.set(n, { name: n, x: colX(c), y, h, col: c, value: valueOf(n), outY: y, inY: y });
        y += h + GAP;
      });
    });
    const order = (n: string) => (colOf.get(n) ?? 0) * 1000 + (rowOf.get(n) ?? 0);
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
      const h = Math.max(1, l.value * k);
      const a = y0.get(i) ?? s.y;
      const b = y1.get(i) ?? t.y;
      const x0 = s.x + NODE_W;
      const x1 = t.x;
      const mx = (x0 + x1) / 2;
      return { i, l, d: `M${x0},${a} C${mx},${a} ${mx},${b} ${x1},${b} L${x1},${b + h} C${mx},${b + h} ${mx},${a + h} ${x0},${a + h} Z` };
    });
    // Libellés : deux lignes si la place existe, une sinon, aucun si le voisin est trop près (survol).
    const labels: { node: Node; top: number; lines: 1 | 2; side: "left" | "right"; maxW: number }[] = [];
    const spacing = colCount > 1 ? colX(1) - colX(0) : width;
    columns.forEach((col, c) => {
      let prevBottom = -Infinity;
      col.forEach((n) => {
        const node = nodes.get(n);
        if (!node) return;
        const cy = node.y + node.h / 2;
        for (const lines of [2, 1] as const) {
          const lh = lines === 2 ? 42 : 20;
          if (lines === 2 && node.h < 30) continue;
          const top = Math.max(0, Math.min(H - lh, cy - lh / 2));
          if (top >= prevBottom + 6) {
            labels.push({ node, top, lines, side: c === 0 ? "left" : "right", maxW: c === 0 ? left - 14 : c === colCount - 1 ? right - 20 : Math.max(80, spacing - 48) });
            prevBottom = top + lh;
            break;
          }
        }
      });
    });
    const total = (columns[0] ?? []).reduce((s, n) => s + valueOf(n), 0);
    return { H, nodes: [...nodes.values()], ribbons, labels, total };
  }, [columns, links, width, height]);

  const alertSet = useMemo(() => new Set(alerts ?? []), [alerts]);
  const touches = (l: MoneyFlowLink) => hover?.kind === "node" && (l.source === hover.name || l.target === hover.name);

  let headLabel = totalLabel;
  let headValue = layout ? formatValue(layout.total) : "";
  if (layout && hover?.kind === "link" && links[hover.i]) {
    headLabel = `${links[hover.i].source} → ${links[hover.i].target}${links[hover.i].estimated ? " · estimated" : ""}`;
    headValue = formatValue(links[hover.i].value);
  } else if (layout && hover?.kind === "node") {
    const node = layout.nodes.find((n) => n.name === hover.name);
    if (node) { headLabel = node.name; headValue = formatValue(node.value); }
  }

  return (
    <div className={cx("rounded-[20px] border border-(--k-border) bg-(--k-glass) p-7 text-(--k-text) shadow-(--k-shadow)", className)}>
      {links.length === 0 ? (
        <p className="text-[15px] text-(--k-muted)">No flow to show.</p>
      ) : (
        <>
          <div className="min-h-[72px]" aria-live="polite">
            <div className="truncate text-[15px] leading-tight text-(--k-muted)">{headLabel}</div>
            <div className="mt-1.5 text-[42px] leading-none font-medium tracking-[-0.03em] tabular-nums">{headValue}</div>
          </div>
          <div ref={wrap} className="relative mt-5" style={{ height }}>
            {layout && (
              <>
                <svg width={width} height={layout.H} className="absolute inset-0 block" role="img" aria-label="Money flow">
                  <defs>
                    <pattern id="k-flow-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                      <rect width="3" height="6" fill="#fff" />
                    </pattern>
                    <mask id="k-flow-hatch-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={layout.H}>
                      <rect width={width} height={layout.H} fill="url(#k-flow-hatch)" />
                    </mask>
                  </defs>
                  {layout.ribbons.map((r) => {
                    if (!r) return null;
                    const on = hover === null ? null : (hover.kind === "link" && hover.i === r.i) || touches(r.l);
                    const alert = alertSet.has(r.l.target) || alertSet.has(r.l.source);
                    return (
                      <path
                        key={r.i}
                        d={r.d}
                        fill={alert ? "var(--k-danger)" : "var(--k-accent)"}
                        opacity={on === null ? 0.3 : on ? 0.62 : 0.1}
                        mask={r.l.estimated ? "url(#k-flow-hatch-mask)" : undefined}
                        className="transition-opacity duration-150"
                        onMouseEnter={() => setHover({ kind: "link", i: r.i })}
                        onMouseLeave={() => setHover(null)}
                      >
                        <title>{`${r.l.source} → ${r.l.target}: ${formatValue(r.l.value)}${r.l.estimated ? " (estimated)" : ""}`}</title>
                      </path>
                    );
                  })}
                  {layout.nodes.map((n) => (
                    <rect
                      key={n.name}
                      x={n.x}
                      y={n.y}
                      width={NODE_W}
                      height={n.h}
                      rx={Math.min(3, n.h / 2)}
                      fill={alertSet.has(n.name) ? "var(--k-danger)" : "var(--k-text)"}
                      tabIndex={0}
                      role="img"
                      aria-label={`${n.name}: ${formatValue(n.value)}`}
                      className="outline-none focus-visible:stroke-(--k-text) focus-visible:stroke-2"
                      onMouseEnter={() => setHover({ kind: "node", name: n.name })}
                      onMouseLeave={() => setHover(null)}
                      onFocus={() => setHover({ kind: "node", name: n.name })}
                      onBlur={() => setHover(null)}
                    />
                  ))}
                </svg>
                {layout.labels.map(({ node, top, lines, side, maxW }) => (
                  <div
                    key={node.name}
                    className={cx("pointer-events-none absolute flex leading-tight", lines === 2 ? "flex-col gap-0.5" : "items-baseline gap-2", side === "left" && (lines === 2 ? "items-end text-right" : "flex-row-reverse"))}
                    style={side === "left" ? { top, right: width - node.x + 12, maxWidth: maxW } : { top, left: node.x + NODE_W + 12, maxWidth: maxW }}
                  >
                    <span className={cx("max-w-full truncate text-[15px] font-medium", alertSet.has(node.name) && "text-(--k-danger)")}>{node.name}</span>
                    <span className="shrink-0 text-[15px] text-(--k-muted) tabular-nums">{formatValue(node.value)}</span>
                  </div>
                ))}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

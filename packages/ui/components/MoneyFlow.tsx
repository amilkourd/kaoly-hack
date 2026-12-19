"use client";
import { useState } from "react";
import { cx } from "./cx";

export type MoneyFlowLink = { source: string; target: string; value: number };

export type MoneyFlowProps = {
  /** Colonnes de nœuds, de gauche à droite (ex. [["Paris","Lyon"], ["Pièces","Main-d'œuvre",…], ["Marge","Pertes"]]). */
  columns: string[][];
  links: MoneyFlowLink[];
  formatValue?: (v: number) => string;
  height?: number;
  className?: string;
};

const fmtEur = (v: number) => `${Math.round(v).toLocaleString("fr-FR")} €`;

/** Sankey sombre, rubans translucides en dégradé chaud (R5). Aucune donnée intégrée. */
export function MoneyFlow({ columns, links, formatValue = fmtEur, height = 360, className }: MoneyFlowProps) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 900;
  const H = height;
  const padT = 16, padB = 16, nodeW = 8, gap = 10;
  const colX = (c: number) => 120 + (c * (W - 240)) / Math.max(1, columns.length - 1);
  const valueOf = (n: string) =>
    Math.max(
      links.filter((l) => l.source === n).reduce((s, l) => s + l.value, 0),
      links.filter((l) => l.target === n).reduce((s, l) => s + l.value, 0),
    );
  const maxColTotal = Math.max(1, ...columns.map((col) => col.reduce((s, n) => s + valueOf(n), 0)));
  const maxCount = Math.max(...columns.map((c) => c.length));
  const k = (H - padT - padB - gap * (maxCount - 1)) / maxColTotal;
  const nodes = new Map<string, { x: number; y: number; h: number; col: number; outY: number; inY: number }>();
  columns.forEach((col, c) => {
    let y = padT;
    col.forEach((n) => {
      const h = Math.max(2, valueOf(n) * k);
      nodes.set(n, { x: colX(c), y, h, col: c, outY: y, inY: y });
      y += h + gap;
    });
  });
  const ribbons = links.map((l) => {
    const s = nodes.get(l.source)!;
    const t = nodes.get(l.target)!;
    const h = l.value * k;
    const y0 = s.outY; s.outY += h;
    const y1 = t.inY; t.inY += h;
    const x0 = s.x + nodeW, x1 = t.x, mx = (x0 + x1) / 2;
    const d = `M${x0},${y0} C${mx},${y0} ${mx},${y1} ${x1},${y1} L${x1},${y1 + h} C${mx},${y1 + h} ${mx},${y0 + h} ${x0},${y0 + h} Z`;
    return { d, l, col: s.col };
  });
  const stops = ["var(--k-money1)", "var(--k-money2)", "var(--k-money3)", "var(--k-money4)"];
  return (
    <div className={cx("relative rounded-(--k-radius-card) border border-(--k-border) bg-(--k-bg) p-4", className)}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: H }} role="img" aria-label="Flux d'argent">
        <defs>
          {columns.slice(0, -1).map((_, c) => (
            <linearGradient key={c} id={`k-money-${c}`} x1="0" x2="1">
              <stop offset="0" stopColor={stops[Math.min(c, 3)]} />
              <stop offset="1" stopColor={stops[Math.min(c + 1, 3)]} />
            </linearGradient>
          ))}
        </defs>
        {ribbons.map((r, i) => (
          <path
            key={i}
            d={r.d}
            fill={`url(#k-money-${r.col})`}
            opacity={hover === null ? 0.35 : hover === i ? 0.85 : 0.12}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            className="transition-opacity"
          />
        ))}
        {[...nodes.entries()].map(([n, p]) => (
          <g key={n}>
            <rect x={p.x} y={p.y} width={nodeW} height={p.h} rx={2} fill={stops[Math.min(p.col, 3)]} />
            <text
              x={p.col === columns.length - 1 ? p.x + nodeW + 8 : p.col === 0 ? p.x - 8 : p.x + nodeW + 6}
              y={p.y + p.h / 2 + 4}
              textAnchor={p.col === 0 ? "end" : "start"}
              className="fill-(--k-text) text-[11px]"
            >
              {n}
            </text>
          </g>
        ))}
      </svg>
      {hover !== null && ribbons[hover] && (
        <div className="pointer-events-none absolute top-4 right-4 rounded-xl bg-(--k-surface2) px-3 py-2 text-xs">
          <div className="text-(--k-muted)">{ribbons[hover].l.source} → {ribbons[hover].l.target}</div>
          <div className="font-mono text-base text-(--k-text)">{formatValue(ribbons[hover].l.value)}</div>
        </div>
      )}
    </div>
  );
}

"use client";
/**
 * ArcGauge — jauge en arc (demi-cercle gradué), la valeur au centre (références R9 « verre_arc-jauges »).
 * Aucune donnée ici : `value` (0..1) vient de l'appelant. `display` est le texte déjà mis en forme (« 48 % »).
 */
import { cx } from "./cx";

export type ArcTone = "green" | "peach" | "ink" | "blue";

const STROKE: Record<ArcTone, string> = {
  green: "var(--k-green)",
  peach: "#f6b48e",
  ink: "var(--k-text)",
  blue: "#7fb4de",
};

export function ArcGauge({ value, display, label, size = 220, tone = "green", ticks = 28, className }: { value: number | null | undefined; display?: string | null; label?: string; size?: number; tone?: ArcTone; ticks?: number; className?: string }) {
  const v = typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : null;
  const w = size;
  const h = size * 0.62;
  const cx0 = w / 2;
  const cy0 = size * 0.52;
  const r = size * 0.42;
  const sw = Math.max(8, size * 0.06);
  // Arc de 200° (de -190° à 10°), ouvert vers le bas, comme les jauges de R9.
  const a0 = Math.PI * (1 + 5 / 180);
  const a1 = Math.PI * (2 - 5 / 180);
  const pt = (a: number, rr = r) => [cx0 + rr * Math.cos(a), cy0 + rr * Math.sin(a)] as const;
  const arc = (from: number, to: number) => {
    const [x0, y0] = pt(from);
    const [x1, y1] = pt(to);
    return `M${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 ${to - from > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)},${y1.toFixed(2)}`;
  };
  const end = v === null ? a0 : a0 + (a1 - a0) * v;
  return (
    <div className={cx("relative shrink-0", className)} style={{ width: w, height: h }} role="img" aria-label={[label, display].filter(Boolean).join(" ")}>
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="absolute inset-0" aria-hidden>
        {Array.from({ length: ticks + 1 }, (_, k) => {
          const a = a0 + ((a1 - a0) * k) / ticks;
          const [x0, y0] = pt(a, r - sw * 1.25);
          const [x1, y1] = pt(a, r - sw * 1.25 - size * 0.035);
          return <line key={k} x1={x0} y1={y0} x2={x1} y2={y1} stroke="var(--k-text)" strokeOpacity={0.18} strokeWidth={1.4} strokeLinecap="round" />;
        })}
        <path d={arc(a0, a1)} fill="none" stroke="var(--k-text)" strokeOpacity={0.08} strokeWidth={sw} strokeLinecap="round" />
        {v !== null && v > 0 && <path d={arc(a0, end)} fill="none" stroke={STROKE[tone]} strokeWidth={sw} strokeLinecap="round" />}
        {v !== null && (() => {
          const [x, y] = pt(end);
          return <circle cx={x} cy={y} r={sw * 0.42} fill="#fff" stroke={STROKE[tone]} strokeWidth={2} />;
        })()}
      </svg>
      <div className="absolute inset-x-0 flex flex-col items-center" style={{ top: cy0 - size * 0.2 }}>
        <span className="font-display leading-none font-bold tracking-[-0.03em] tabular-nums" style={{ fontSize: Math.round(size * 0.2) }}>{display ?? "–"}</span>
        {label && <span className="mt-1.5 text-center leading-tight text-(--k-muted)" style={{ fontSize: Math.max(12, Math.round(size * 0.065)) }}>{label}</span>}
      </div>
    </div>
  );
}

/** Courbe simple (références R9) : une ligne lissée et une aire pâle dessous, le dernier point mis en avant. */
export function Sparkline({ values, height = 90, className, tone = "green" }: { values: number[]; height?: number; className?: string; tone?: ArcTone }) {
  if (values.length < 2) return null;
  const W = 300;
  const H = height;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * (W - 12) + 6, H - 8 - ((v - min) / span) * (H - 22)] as const);
  const d = pts.map(([x, y], i) => {
    if (i === 0) return `M${x},${y}`;
    const [px, py] = pts[i - 1];
    const mx = (px + x) / 2;
    return `C${mx},${py} ${mx},${y} ${x},${y}`;
  }).join(" ");
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={cx("block w-full", className)} style={{ height }} aria-hidden>
      <path d={`${d} L${lx},${H} L${pts[0][0]},${H} Z`} fill={STROKE[tone]} fillOpacity={0.18} />
      <path d={d} fill="none" stroke={STROKE[tone]} strokeWidth={3} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={lx} cy={ly} r={5} fill="#fff" stroke={STROKE[tone]} strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

"use client";
/**
 * ArcGauge — jauge en arc (demi-cercle gradué), la valeur au centre (références R9 « verre_arc-jauges »).
 * Aucune donnée ici : `value` (0..1) vient de l'appelant. `display` est le texte déjà mis en forme (« 48 % »).
 */
import { cx } from "./cx";

export type ArcTone = "green" | "peach" | "ink" | "blue";

const STROKE: Record<ArcTone, string> = {
  green: "var(--k-green)",
  peach: "#f3a77f",
  ink: "#111",
  blue: "#7fb4de",
};

/**
 * `sweep` : 180 (demi-arc, marges) ou 270 (précision du modèle). Arc noir #111 sur une piste à 8 %, graduation fine
 * à l'extérieur comme `verre_arc-jauges-fond-rose.png`, la valeur fine (300) au centre, le libellé 13 px dessous.
 */
export function ArcGauge({ value, display, label, size = 220, tone = "ink", sweep = 180, ticks, fluid, className }: { value: number | null | undefined; display?: string | null; label?: string; size?: number; tone?: ArcTone; sweep?: 180 | 270; ticks?: number; /** Remplit son parent (qui doit avoir une hauteur) en gardant ses proportions : la jauge grandit avec la carte. */ fluid?: boolean; className?: string }) {
  const v = typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : null;
  const w = size;
  const r = size * 0.4;
  const sw = Math.max(6, size * 0.045);
  const cx0 = w / 2;
  const cy0 = size * 0.5;
  const h = sweep === 180 ? cy0 + sw : size * 0.9;
  const span = (sweep * Math.PI) / 180;
  const a0 = Math.PI * 1.5 - span / 2;
  const a1 = a0 + span;
  const n = ticks ?? (sweep === 180 ? 40 : 54);
  // Arrondi à 2 décimales : mêmes attributs côté serveur et côté navigateur (sinon écart d'hydratation sur le dernier chiffre).
  const pt = (a: number, rr = r) => [Math.round((cx0 + rr * Math.cos(a)) * 100) / 100, Math.round((cy0 + rr * Math.sin(a)) * 100) / 100] as const;
  const arc = (from: number, to: number) => {
    const [x0, y0] = pt(from);
    const [x1, y1] = pt(to);
    return `M${x0.toFixed(2)},${y0.toFixed(2)} A${r},${r} 0 ${to - from > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)},${y1.toFixed(2)}`;
  };
  const end = v === null ? a0 : a0 + (a1 - a0) * v;
  const num = Math.min(44, Math.round(size * 0.19));
  const marks = (
    <>
      {Array.from({ length: n + 1 }, (_, k) => {
        const a = a0 + ((a1 - a0) * k) / n;
        const long = k % 5 === 0;
        const [x0, y0] = pt(a, r + sw * 0.9);
        const [x1, y1] = pt(a, r + sw * 0.9 + (long ? size * 0.045 : size * 0.025));
        return <line key={k} x1={x0} y1={y0} x2={x1} y2={y1} stroke="#111" strokeOpacity={long ? 0.3 : 0.16} strokeWidth={1} strokeLinecap="round" />;
      })}
      <path d={arc(a0, a1)} fill="none" stroke="#111" strokeOpacity={0.08} strokeWidth={sw} strokeLinecap="round" />
      {v !== null && v > 0 && <path d={arc(a0, end)} fill="none" stroke={STROKE[tone]} strokeWidth={sw} strokeLinecap="round" />}
    </>
  );
  if (fluid) {
    const ty = sweep === 180 ? cy0 - 22 : cy0 + num * 0.22;
    return (
      <div className={cx("relative min-h-0 w-full flex-1", className)} role="img" aria-label={[label, display].filter(Boolean).join(" ")}>
        <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet" className="absolute inset-0 size-full overflow-visible" aria-hidden>
          {marks}
          <text x={cx0} y={ty} textAnchor="middle" fontSize={num} fontWeight={300} fill="#111" letterSpacing="-0.02em">{display ?? "–"}</text>
          {label && <text x={cx0} y={ty + 22} textAnchor="middle" fontSize={13} fill="rgba(17,17,17,0.6)">{label}</text>}
        </svg>
      </div>
    );
  }
  return (
    <div className={cx("relative shrink-0", className)} style={{ width: w, height: h }} role="img" aria-label={[label, display].filter(Boolean).join(" ")}>
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="absolute inset-0 overflow-visible" aria-hidden>
        {Array.from({ length: n + 1 }, (_, k) => {
          const a = a0 + ((a1 - a0) * k) / n;
          const long = k % 5 === 0;
          const [x0, y0] = pt(a, r + sw * 0.9);
          const [x1, y1] = pt(a, r + sw * 0.9 + (long ? size * 0.045 : size * 0.025));
          return <line key={k} x1={x0} y1={y0} x2={x1} y2={y1} stroke="#111" strokeOpacity={long ? 0.3 : 0.16} strokeWidth={1} strokeLinecap="round" />;
        })}
        <path d={arc(a0, a1)} fill="none" stroke="#111" strokeOpacity={0.08} strokeWidth={sw} strokeLinecap="round" />
        {v !== null && v > 0 && <path d={arc(a0, end)} fill="none" stroke={STROKE[tone]} strokeWidth={sw} strokeLinecap="round" />}
      </svg>
      <div className="absolute inset-x-0 flex flex-col items-center" style={{ top: sweep === 180 ? cy0 - num - 16 : cy0 - num * 0.62 }}>
        <span className="font-display leading-none font-light tracking-[-0.02em] tabular-nums" style={{ fontSize: num }}>{display ?? "–"}</span>
        {label && <span className="mt-1.5 text-center text-[13px] leading-tight text-(--k-muted)">{label}</span>}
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
      <path d={`${d} L${lx},${H} L${pts[0][0]},${H} Z`} fill={STROKE[tone]} fillOpacity={tone === "ink" ? 0.06 : 0.18} />
      <path d={d} fill="none" stroke={STROKE[tone]} strokeWidth={2} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={lx} cy={ly} r={5} fill="#fff" stroke={STROKE[tone]} strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

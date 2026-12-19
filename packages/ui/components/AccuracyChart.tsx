import { cx } from "./cx";

export type AccuracyPoint = { x: number; accuracy: number; label?: string };

export type AccuracyChartProps = {
  points: AccuracyPoint[];
  /** Libellé de l'axe x : "époque" ou "version". */
  xLabel?: string;
  /** Ligne horizontale (ex. seuil d'automatisation), 0..1. */
  threshold?: number;
  height?: number;
  className?: string;
};

export function AccuracyChart({ points, xLabel = "époque", threshold, height = 180, className }: AccuracyChartProps) {
  const W = 600;
  const H = height;
  const pl = 36, pr = 12, pt = 12, pb = 22;
  const xs = points.map((p) => p.x);
  const minX = Math.min(...xs, 0);
  const maxX = Math.max(...xs, 1);
  const X = (x: number) => pl + ((x - minX) / (maxX - minX || 1)) * (W - pl - pr);
  const Y = (a: number) => pt + (1 - a) * (H - pt - pb);
  const d = points.map((p, i) => `${i ? "L" : "M"}${X(p.x).toFixed(1)},${Y(p.accuracy).toFixed(1)}`).join(" ");
  const area = points.length ? `${d} L${X(points[points.length - 1].x)},${Y(0)} L${X(points[0].x)},${Y(0)} Z` : "";
  const last = points[points.length - 1];
  return (
    <div className={cx("rounded-(--k-radius-card) border border-(--k-border) bg-(--k-surface) p-5", className)}>
      <div className="mb-1 flex items-baseline justify-between text-xs text-(--k-muted)">
        <span>Précision (jeu de test fixe)</span>
        {last && <span className="text-3xl font-semibold text-(--k-text) tabular-nums">{(last.accuracy * 100).toFixed(1)}<span className="ml-1 text-sm text-(--k-muted)">%</span></span>}
      </div>
      {points.length === 0 ? (
        <div className="flex items-center justify-center text-xs text-(--k-faint)" style={{ height: H }}>Aucun entraînement pour l'instant</div>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: H }} preserveAspectRatio="none" role="img" aria-label="Courbe de précision">
          {[0, 0.25, 0.5, 0.75, 1].map((g) => (
            <g key={g}>
              <line x1={pl} x2={W - pr} y1={Y(g)} y2={Y(g)} className="stroke-(--k-border)" strokeWidth={1} />
              <text x={pl - 6} y={Y(g) + 3} textAnchor="end" className="fill-(--k-faint) font-mono text-[10px]">{g * 100}</text>
            </g>
          ))}
          {threshold !== undefined && (
            <line x1={pl} x2={W - pr} y1={Y(threshold)} y2={Y(threshold)} className="stroke-(--k-warning)" strokeDasharray="4 4" strokeWidth={1} />
          )}
          <defs>
            <linearGradient id="k-acc-stroke" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="var(--k-accent)" stopOpacity={0.15} />
              <stop offset="1" stopColor="var(--k-accent)" stopOpacity={1} />
            </linearGradient>
          </defs>
          <path d={area} className="fill-(--k-accent-soft)" opacity={0.5} />
          <path d={d} fill="none" stroke="url(#k-acc-stroke)" strokeWidth={2.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          {last && <circle cx={X(last.x)} cy={Y(last.accuracy)} r={3.5} className="fill-(--k-accent)" />}
          <text x={W - pr} y={H - 4} textAnchor="end" className="fill-(--k-faint) text-[10px]">{xLabel}</text>
        </svg>
      )}
    </div>
  );
}

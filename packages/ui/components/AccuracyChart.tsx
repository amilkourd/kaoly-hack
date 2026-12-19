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

/** Courbe de précision : le dernier chiffre en grand, une ligne d'un seul accent, le seuil en pointillés. Aucun axe chiffré. */
export function AccuracyChart({ points, xLabel = "round", threshold, height = 180, className }: AccuracyChartProps) {
  const W = 600;
  const H = height;
  const pt = 8, pb = 8;
  const xs = points.map((p) => p.x);
  const minX = Math.min(...xs, 0);
  const maxX = Math.max(...xs, 1);
  const X = (x: number) => ((x - minX) / (maxX - minX || 1)) * W;
  const Y = (a: number) => pt + (1 - a) * (H - pt - pb);
  const d = points.map((p, i) => `${i ? "L" : "M"}${X(p.x).toFixed(1)},${Y(p.accuracy).toFixed(1)}`).join(" ");
  const area = points.length ? `${d} L${X(points[points.length - 1].x)},${Y(0)} L${X(points[0].x)},${Y(0)} Z` : "";
  const last = points[points.length - 1];
  return (
    <div className={cx("flex h-full min-w-0 flex-col rounded-[32px] bg-(--k-glass) p-7 text-(--k-text) shadow-(--k-shadow)", className)}>
      <div className="flex items-baseline gap-1.5">
        <span className="text-[46px] leading-[0.9] font-medium tracking-[-0.03em] tabular-nums">{last ? (last.accuracy * 100).toFixed(1) : "–"}</span>
        {last && <span className="text-[17px] font-medium">%</span>}
      </div>
      {points.length === 0 ? (
        <p className="mt-4 text-[15px] text-(--k-muted)">No training run yet.</p>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} className="mt-5 w-full" style={{ height: H }} preserveAspectRatio="none" role="img" aria-label={`Accuracy per ${xLabel}`}>
          {[0, 0.5, 1].map((g) => (
            <line key={g} x1={0} x2={W} y1={Y(g)} y2={Y(g)} className="stroke-(--k-border)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          ))}
          {threshold !== undefined && (
            <line x1={0} x2={W} y1={Y(threshold)} y2={Y(threshold)} className="stroke-(--k-text)/40" strokeDasharray="4 5" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
          )}
          <path d={area} className="fill-(--k-accent-soft)" />
          <path d={d} fill="none" stroke="var(--k-accent)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
    </div>
  );
}

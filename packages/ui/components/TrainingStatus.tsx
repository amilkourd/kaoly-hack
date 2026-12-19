import { cx } from "./cx";

export type TrainingStatusProps = {
  label: string;
  /** 0..1, lié à la vraie progression (époque courante / total). null = pas d'entraînement en cours. */
  progress?: number | null;
  /** Chiffre final ou courant (ex. précision), déjà mis en forme. */
  value?: string | number | null;
  unit?: string;
  className?: string;
};

/** État d'un entraînement, sans décor : un libellé, un chiffre, une barre liée à `progress`. */
export function TrainingStatus({ label, progress, value, unit, className }: TrainingStatusProps) {
  const p = typeof progress === "number" ? Math.max(0, Math.min(1, progress)) : null;
  return (
    <div className={cx("flex min-w-0 flex-col gap-4 rounded-[20px] border border-(--k-border) bg-(--k-glass) p-6 text-(--k-text) shadow-(--k-shadow)", className)}>
      <div className="text-[17px] leading-tight text-(--k-muted)">{label}</div>
      {value != null && (
        <div className="flex items-baseline gap-1.5">
          <span className="text-[46px] leading-[0.9] font-medium tracking-[-0.03em] tabular-nums">{value}</span>
          {unit && <span className="text-[17px] font-medium">{unit}</span>}
        </div>
      )}
      {p !== null && (
        <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)} className="h-[6px] overflow-hidden rounded-full bg-(--k-surface2)">
          <div className="h-full rounded-full bg-(--k-text) transition-[width] duration-200" style={{ width: `${(p * 100).toFixed(1)}%` }} />
        </div>
      )}
    </div>
  );
}

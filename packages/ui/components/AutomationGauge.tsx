import { cx } from "./cx";

export type AutomationTask = {
  task: string;
  /** Taux d'accord modèle / bureau en mode ombre, 0..1. */
  agreement: number;
  /** Nombre de décisions observées. */
  samples: number;
};

export type AutomationGaugeProps = {
  tasks: AutomationTask[];
  /** Seuil au-delà duquel la tâche pourrait être validée seule, 0..1. */
  threshold: number;
  className?: string;
};

export function AutomationGauge({ tasks, threshold, className }: AutomationGaugeProps) {
  return (
    <div className={cx("rounded-(--k-radius-card) border border-(--k-border) bg-(--k-surface) p-4", className)}>
      <div className="mb-3 flex items-baseline justify-between text-xs text-(--k-muted)">
        <span>Part du travail du bureau automatisable (mode ombre)</span>
        <span>threshold <b className="font-mono text-(--k-warning)">{Math.round(threshold * 100)} %</b></span>
      </div>
      <div className="flex flex-col gap-3">
        {tasks.map((t) => {
          const pct = Math.round(t.agreement * 100);
          const ok = t.agreement >= threshold;
          return (
            <div key={t.task}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-(--k-text)">{t.task}</span>
                <span className="font-mono text-(--k-muted) tabular-nums">
                  <b className={ok ? "text-(--k-success)" : "text-(--k-text)"}>{pct} %</b> · {t.samples} decisions
                </span>
              </div>
              <div className="relative h-2 rounded-full bg-(--k-surface3)">
                <div className={cx("h-full rounded-full", ok ? "bg-(--k-success)" : "bg-(--k-info)")} style={{ width: `${pct}%` }} />
                <div className="absolute -top-1 -bottom-1 w-px bg-(--k-warning)" style={{ left: `${threshold * 100}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

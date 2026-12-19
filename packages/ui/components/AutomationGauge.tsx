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

/** Accord modèle / bureau par tâche (mode ombre) : un libellé, un pourcentage, une barre. Noire quand le seuil est atteint. */
export function AutomationGauge({ tasks, threshold, className }: AutomationGaugeProps) {
  return (
    <div className={cx("flex h-full min-w-0 flex-col gap-5 rounded-[32px] bg-(--k-glass) p-7 text-(--k-text) shadow-(--k-shadow)", className)}>
      {tasks.length === 0 && <p className="text-[15px] text-(--k-muted)">No decision observed yet.</p>}
      {tasks.map((t) => {
        const pct = Math.round(t.agreement * 100);
        const ok = t.agreement >= threshold;
        return (
          <div key={t.task} title={`${t.samples} decisions`}>
            <div className="flex items-baseline justify-between gap-4">
              <span className="truncate text-[16px] leading-tight">{t.task}</span>
              <span className={cx("shrink-0 text-[16px] leading-tight font-semibold tabular-nums", !ok && "text-(--k-muted)")}>{pct} %</span>
            </div>
            <div className="relative mt-2.5 h-[8px] rounded-full bg-(--k-surface2)">
              <div className={cx("h-full rounded-full", ok ? "bg-(--k-text)" : "bg-(--k-faint)")} style={{ width: `${pct}%` }} />
              <div className="absolute -top-1 -bottom-1 w-[2px] rounded-full bg-(--k-text)/35" style={{ left: `${threshold * 100}%` }} />
            </div>
          </div>
        );
      })}
      <p className="mt-auto text-[14px] leading-none text-(--k-faint) tabular-nums">Shadow mode · threshold {Math.round(threshold * 100)} %</p>
    </div>
  );
}

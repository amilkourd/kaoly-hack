import { cx } from "./cx";

export type TimelineStep = {
  label: string;
  detail?: string;
  state: "done" | "current" | "todo";
  at?: string;
};

export type InterventionTimelineProps = {
  steps: TimelineStep[];
  /** Gros chiffre en bas (ex. ETA du technicien). */
  eta?: { value: string; unit: string; label?: string };
  className?: string;
};

/** Fil d'une intervention : nœuds lumineux sur une ligne pointillée (R1). */
export function InterventionTimeline({ steps, eta, className }: InterventionTimelineProps) {
  return (
    <div className={cx("flex flex-col rounded-(--k-radius-card) border border-(--k-border) bg-(--k-surface) p-5", className)}>
      <ol className="relative flex flex-col gap-5">
        <span className="absolute top-3 bottom-3 left-[11px] border-l border-dashed border-(--k-border-strong)" aria-hidden />
        {steps.map((s, i) => (
          <li key={i} className="relative flex items-start gap-3">
            <span
              className={cx(
                "relative z-10 mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full",
                s.state === "done" && "bg-(--k-surface3)",
                s.state === "current" && "bg-(--k-accent-soft) shadow-[0_0_16px_var(--k-accent-glow)]",
                s.state === "todo" && "bg-(--k-surface2)",
              )}
            >
              <span
                className={cx(
                  "rounded-full",
                  s.state === "done" && "size-2.5 bg-(--k-text)",
                  s.state === "current" && "size-3 bg-(--k-accent)",
                  s.state === "todo" && "size-2.5 bg-(--k-faint)",
                )}
              />
            </span>
            <div className="min-w-0 flex-1">
              <div className={cx("text-sm", s.state === "todo" ? "text-(--k-faint)" : "text-(--k-text)")}>{s.label}</div>
              {s.detail && <div className="text-xs text-(--k-muted)">{s.detail}</div>}
            </div>
            {s.at && <span className="font-mono text-[11px] text-(--k-faint)">{s.at}</span>}
          </li>
        ))}
      </ol>
      {eta && (
        <div className="mt-5 flex items-baseline justify-end gap-1.5">
          {eta.label && <span className="mr-auto text-xs text-(--k-muted)">{eta.label}</span>}
          <span className="text-4xl font-semibold text-(--k-text) tabular-nums">{eta.value}</span>
          <span className="text-sm text-(--k-muted)">{eta.unit}</span>
        </div>
      )}
    </div>
  );
}

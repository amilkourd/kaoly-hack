import type { ReactNode } from "react";
import { StepProgress } from "./InterventionRow";
import { cx } from "./cx";

export type TrainingStatusProps = {
  label: string;
  /** 0..1, lié à une vraie valeur (époque courante / total, ou précision). null = pas de barre. */
  progress?: number | null;
  /** Chiffre final ou courant (ex. précision), déjà mis en forme. */
  value?: string | number | null;
  unit?: string;
  /** Une ligne grise sous le chiffre (« correct diagnoses »). */
  caption?: string;
  /** Icône à gauche du libellé, dans un rond à bordure fine. */
  icon?: ReactNode;
  /** Pied de carte : le bouton « Retrain », fourni par l'appelant. */
  action?: ReactNode;
  className?: string;
};

/**
 * La carte « Model » du concept Brain, sans décor : un libellé, un très gros chiffre, une ligne grise,
 * la barre hachurée verte liée à `progress`, et l'action en bas.
 */
export function TrainingStatus({ label, progress, value, unit, caption, icon, action, className }: TrainingStatusProps) {
  const p = typeof progress === "number" ? Math.max(0, Math.min(1, progress)) : null;
  return (
    <div className={cx("flex h-full min-w-0 flex-col rounded-[32px] bg-(--k-glass) p-8 text-(--k-text) shadow-(--k-shadow)", className)}>
      <div className="flex items-center gap-4 text-[19px] leading-none text-(--k-muted)">
        {icon && <span className="flex size-[52px] shrink-0 items-center justify-center rounded-full border border-(--k-border) text-(--k-text)">{icon}</span>}
        {label}
      </div>
      {value != null && (
        <div className="mt-10 flex items-baseline gap-2 font-display font-bold tracking-[-0.03em]">
          <span className="text-[clamp(48px,4.8vw,68px)] leading-[0.9] tabular-nums">{value}</span>
          {unit && <span className="text-[clamp(48px,4.8vw,68px)] leading-[0.9]">{unit}</span>}
        </div>
      )}
      {caption && <div className="mt-4 text-[21px] leading-tight text-(--k-faint)">{caption}</div>}
      {p !== null && <StepProgress value={p} label={label} className="mt-7 h-[20px]!" />}
      {action && <div className="mt-auto pt-9">{action}</div>}
    </div>
  );
}

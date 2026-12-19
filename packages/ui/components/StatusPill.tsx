import type { InterventionStatus } from "../types";
import { cx } from "./cx";

const MAP: Record<InterventionStatus, { label: string; dot: string }> = {
  nouveau: { label: "Nouveau", dot: "bg-(--k-info)" },
  a_valider: { label: "À valider", dot: "bg-(--k-warning)" },
  planifie: { label: "Planifié", dot: "bg-(--k-planned)" },
  en_cours: { label: "En cours", dot: "bg-(--k-progress) shadow-[0_0_8px_var(--k-accent-glow)]" },
  termine: { label: "Terminé", dot: "bg-(--k-success)" },
  probleme: { label: "Problème", dot: "bg-(--k-danger)" },
};

export const STATUS_LABELS = Object.fromEntries(
  Object.entries(MAP).map(([k, v]) => [k, v.label]),
) as Record<InterventionStatus, string>;

export type StatusPillProps = { status: InterventionStatus; className?: string };

/** Pilule grise, seul le point est coloré (R4). */
export function StatusPill({ status, className }: StatusPillProps) {
  const s = MAP[status];
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full bg-(--k-surface3) px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-(--k-text)", className)}>
      <span className={cx("size-1.5 rounded-full", s.dot)} />
      {s.label}
    </span>
  );
}

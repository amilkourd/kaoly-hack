import type { InterventionStatus } from "../types";
import { cx } from "./cx";

const MAP: Record<InterventionStatus, { label: string; dot: string }> = {
  nouveau: { label: "New", dot: "border-[1.5px] border-(--k-muted)" },
  a_valider: { label: "To validate", dot: "bg-(--k-text)" },
  planifie: { label: "Scheduled", dot: "border-[1.5px] border-(--k-text)" },
  en_cours: { label: "In progress", dot: "bg-(--k-accent)" },
  termine: { label: "Done", dot: "bg-(--k-faint)" },
  probleme: { label: "Issue", dot: "bg-(--k-danger)" },
};

/** Libellés anglais des statuts affichés. */
export const STATUS_LABELS = Object.fromEntries(
  Object.entries(MAP).map(([k, v]) => [k, v.label]),
) as Record<InterventionStatus, string>;

export type StatusPillProps = { status: InterventionStatus; /** Libellé humain à afficher à la place du libellé par défaut (ex. « Waiting for a part »). */ label?: string; className?: string };

/** Pilule grise ; seul le point porte l'état : turquoise = ce qui vit, rouge = alerte, le reste en encre / gris. */
export function StatusPill({ status, label, className }: StatusPillProps) {
  const s = MAP[status];
  return (
    <span className={cx("inline-flex h-[28px] items-center gap-2 rounded-full bg-(--k-text)/[0.07] px-3 text-[13px] leading-none font-medium whitespace-nowrap text-(--k-text)", className)}>
      <span className={cx("size-[8px] rounded-full", s.dot)} />
      {label ?? s.label}
    </span>
  );
}

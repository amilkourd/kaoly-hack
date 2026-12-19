import type { Site } from "../types";
import { cx } from "./cx";

export type SiteBadgeProps = { site: Site; className?: string; compact?: boolean };

export function SiteBadge({ site, className, compact }: SiteBadgeProps) {
  const paris = site === "paris";
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase",
        paris ? "text-(--k-paris) bg-(--k-paris-soft)" : "text-(--k-lyon) bg-(--k-lyon-soft)",
        className,
      )}
    >
      {compact ? (paris ? "PAR" : "LYO") : paris ? "Paris" : "Lyon"}
    </span>
  );
}

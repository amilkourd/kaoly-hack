import type { Site } from "../types";
import { cx } from "./cx";

export type SiteBadgeProps = { site: Site; className?: string; compact?: boolean };

/** Ville : légende en capitales espacées (R3), sans fond. Le ton vient de l'image (ciel profond / crête chaude). */
export function SiteBadge({ site, className, compact }: SiteBadgeProps) {
  const paris = site === "paris";
  return (
    <span className={cx("inline-flex items-center text-[10px] leading-none font-semibold tracking-[0.14em] uppercase", paris ? "text-(--k-paris)" : "text-(--k-lyon)", className)}>
      {compact ? (paris ? "PAR" : "LYO") : paris ? "Paris" : "Lyon"}
    </span>
  );
}

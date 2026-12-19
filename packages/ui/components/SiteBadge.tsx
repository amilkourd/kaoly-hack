import type { Site } from "../types";
import { cx } from "./cx";

export type SiteBadgeProps = { site: Site; className?: string; /** Conservé pour compatibilité : le nom de la ville est toujours écrit en entier (pas de code « PAR » / « LYO »). */ compact?: boolean };

/** Ville, en toutes lettres. Sans fond ; le ton vient de l'image (ciel profond / crête chaude). */
export function SiteBadge({ site, className }: SiteBadgeProps) {
  const paris = site === "paris";
  return <span className={cx("inline-flex items-center text-[13px] leading-none font-medium", paris ? "text-(--k-paris)" : "text-(--k-lyon)", className)}>{paris ? "Paris" : "Lyon"}</span>;
}

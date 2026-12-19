import type { ReactNode } from "react";
import { cx } from "./cx";

export type StatBarItem = { icon?: ReactNode; value: string; label?: string; title?: string };

export type StatBarProps = { items: StatBarItem[]; /** paper = sur carte claire (R4) · glass = sur l'image. */ tone?: "paper" | "glass"; className?: string };

/** R4 : barre pilule gris clair contenant des stats à icône fine (« 26 ski runs · 112 km · 8 types »). */
export function StatBar({ items, tone = "paper", className }: StatBarProps) {
  return (
    <ul
      className={cx(
        "flex min-h-[50px] flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-[25px] px-5 py-[13px] text-[15.5px] leading-[22px]",
        tone === "glass" ? "bg-(--k-text)/[0.07] text-(--k-muted)" : "bg-(--k-surface2) text-(--k-muted)",
        className,
      )}
    >
      {items.map((it, i) => (
        <li key={i} title={it.title} className="inline-flex min-w-0 items-center gap-2">
          {it.icon && <span className="shrink-0">{it.icon}</span>}
          <span className="truncate">
            <span className="tabular-nums">{it.value}</span>
            {it.label ? ` ${it.label}` : ""}
          </span>
        </li>
      ))}
    </ul>
  );
}

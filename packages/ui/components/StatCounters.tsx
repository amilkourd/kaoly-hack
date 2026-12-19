import { cx } from "./cx";

export type StatCounter = { label: string; value: number | string };

/** Quelques compteurs alignés : le chiffre, puis son libellé en gris. */
export function StatCounters({ items, className }: { items: StatCounter[]; className?: string }) {
  return (
    <div className={cx("flex flex-wrap gap-x-10 gap-y-4", className)}>
      {items.map((it) => (
        <div key={it.label} className="flex flex-col gap-1.5">
          <span className="text-[30px] leading-none font-medium tracking-[-0.02em] text-(--k-text) tabular-nums">{it.value}</span>
          <span className="text-[15px] leading-tight text-(--k-muted)">{it.label}</span>
        </div>
      ))}
    </div>
  );
}

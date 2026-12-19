import { cx } from "./cx";

export type StatCounter = { label: string; value: number | string };

/** 3 compteurs mono alignés, libellé dessous (R6). */
export function StatCounters({ items, className }: { items: StatCounter[]; className?: string }) {
  return (
    <div className={cx("flex justify-around gap-6", className)}>
      {items.map((it) => (
        <div key={it.label} className="flex flex-col items-center">
          <span className="font-mono text-3xl text-(--k-text) tabular-nums">
            {typeof it.value === "number" ? String(it.value).padStart(2, "0") : it.value}
          </span>
          <span className="text-[11px] text-(--k-muted)">{it.label}</span>
        </div>
      ))}
    </div>
  );
}

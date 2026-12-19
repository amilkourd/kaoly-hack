import { cx } from "./cx";

export type DatasetCounterItem = { label: string; count: number; icon?: string };

export type DatasetCounterProps = {
  title?: string;
  total: number;
  items: DatasetCounterItem[];
  /** Étiquette d'honnêteté, ex. "jeu de démo". */
  tag?: string;
  className?: string;
};

const fmt = (n: number) => n.toLocaleString("en-GB");

/** Exemples collectés : le total en grand, le détail par source en une ligne. `tag` = mention d'honnêteté (ex. « demo set »). */
export function DatasetCounter({ title = "Examples collected today", total, items, tag, className }: DatasetCounterProps) {
  return (
    <div className={cx("flex h-full min-w-0 flex-col rounded-[32px] bg-(--k-glass) p-7 text-(--k-text) shadow-(--k-shadow)", className)}>
      <div className="flex items-baseline justify-between gap-4 text-[17px] leading-tight text-(--k-muted)">
        <span className="truncate">{title}</span>
        {tag && <span className="shrink-0 text-[14px] text-(--k-faint)">{tag}</span>}
      </div>
      <div className="mt-3.5 text-[46px] leading-[0.9] font-medium tracking-[-0.03em] tabular-nums">{fmt(total)}</div>
      {items.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
          {items.map((it) => (
            <div key={it.label} className="flex items-baseline gap-2">
              <span className="text-[17px] font-semibold tabular-nums">{fmt(it.count)}</span>
              <span className="text-[15px] text-(--k-muted)">{it.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

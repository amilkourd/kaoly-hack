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

const fmt = (n: number) => n.toLocaleString("fr-FR");

export function DatasetCounter({ title = "Exemples collectés aujourd'hui", total, items, tag, className }: DatasetCounterProps) {
  return (
    <div className={cx("rounded-(--k-radius-card) border border-(--k-border) bg-(--k-surface) p-4", className)}>
      <div className="flex items-center justify-between text-xs text-(--k-muted)">
        <span>{title}</span>
        {tag && <span className="rounded bg-(--k-warning-soft) px-1.5 py-0.5 text-[10px] font-semibold text-(--k-warning) uppercase">{tag}</span>}
      </div>
      <div className="mt-1 font-mono text-3xl font-semibold text-(--k-text) tabular-nums">{fmt(total)}</div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {items.map((it) => (
          <div key={it.label} className="rounded-lg bg-(--k-surface2) px-2 py-1.5">
            <div className="text-[11px] text-(--k-muted)">{it.icon ? `${it.icon} ` : ""}{it.label}</div>
            <div className="font-mono text-sm text-(--k-text) tabular-nums">{fmt(it.count)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

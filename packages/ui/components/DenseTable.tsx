"use client";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { cx } from "./cx";

export type DenseColumn<T> = {
  key: string;
  header: string;
  /** Valeur utilisée pour trier et filtrer. */
  value: (row: T) => string | number;
  render?: (row: T) => ReactNode;
  align?: "left" | "right";
  width?: string;
};

export type DenseTableProps<T> = {
  columns: DenseColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowActivate?: (row: T) => void;
  filterPlaceholder?: string;
  className?: string;
};

/** Table dense : tri par colonne, filtre texte, navigation ↑ ↓ et Entrée. */
export function DenseTable<T>({ columns, rows, rowKey, onRowActivate, filterPlaceholder = "Filtrer…", className }: DenseTableProps<T>) {
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const body = useRef<HTMLTableSectionElement>(null);

  const view = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let r = needle ? rows.filter((row) => columns.some((c) => String(c.value(row)).toLowerCase().includes(needle))) : rows;
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      if (col) r = [...r].sort((a, b) => (col.value(a) > col.value(b) ? 1 : col.value(a) < col.value(b) ? -1 : 0) * sort.dir);
    }
    return r;
  }, [rows, columns, q, sort]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(view.length - 1, a + 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    if (e.key === "Enter" && onRowActivate && view[active]) onRowActivate(view[active]);
  };

  return (
    <div className={cx("flex flex-col overflow-hidden rounded-(--k-radius-card) border border-(--k-border) bg-(--k-surface)", className)}>
      <div className="border-b border-(--k-border) p-2">
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setActive(0); }}
          placeholder={filterPlaceholder}
          className="w-full rounded-md bg-(--k-surface2) px-2.5 py-1.5 text-sm text-(--k-text) outline-none placeholder:text-(--k-faint) focus:ring-1 focus:ring-(--k-accent)"
        />
      </div>
      <div className="overflow-auto outline-none" tabIndex={0} onKeyDown={onKey} aria-label="Tableau, flèches pour naviguer">
        <table className="w-full border-collapse text-sm">
          <thead className="sticky top-0 bg-(--k-surface)">
            <tr>
              {columns.map((c) => (
                <th key={c.key} style={{ width: c.width }} className={cx("border-b border-(--k-border) px-3 py-2 text-[11px] font-medium text-(--k-muted)", c.align === "right" ? "text-right" : "text-left")}>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 hover:text-(--k-text)"
                    onClick={() => setSort((s) => (s?.key === c.key ? { key: c.key, dir: s.dir === 1 ? -1 : 1 } : { key: c.key, dir: 1 }))}
                  >
                    {c.header}
                    {sort?.key === c.key && <span>{sort.dir === 1 ? "↑" : "↓"}</span>}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={body}>
            {view.map((row, i) => (
              <tr
                key={rowKey(row)}
                onClick={() => { setActive(i); onRowActivate?.(row); }}
                className={cx("h-9 border-b border-(--k-border)/60", i === active ? "bg-(--k-surface2)" : "hover:bg-(--k-surface2)/50", onRowActivate && "cursor-pointer")}
              >
                {columns.map((c) => (
                  <td key={c.key} className={cx("px-3 text-(--k-text)", c.align === "right" ? "text-right font-mono tabular-nums" : "")}>
                    {c.render ? c.render(row) : c.value(row)}
                  </td>
                ))}
              </tr>
            ))}
            {view.length === 0 && (
              <tr><td colSpan={columns.length} className="px-3 py-6 text-center text-xs text-(--k-faint)">Aucun résultat</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

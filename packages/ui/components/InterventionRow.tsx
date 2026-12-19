"use client";
import type { InterventionStatus, Site } from "../types";
import { SiteBadge } from "./SiteBadge";
import { StatusPill } from "./StatusPill";
import { cx } from "./cx";

export type InterventionRowProps = {
  client: string;
  site: Site;
  equipment?: string;
  predictedFault: string;
  /** 0..1 */
  confidence: number;
  status: InterventionStatus;
  live?: boolean;
  time?: string;
  technician?: string;
  selected?: boolean;
  onSelect?: () => void;
};

export function InterventionRow(p: InterventionRowProps) {
  const pct = Math.round(p.confidence * 100);
  const confCls = pct >= 80 ? "bg-(--k-success)" : pct >= 60 ? "bg-(--k-warning)" : "bg-(--k-danger)";
  const content = (
    <>
      <div className="flex w-14 shrink-0 flex-col items-start gap-1">
        <SiteBadge site={p.site} compact />
        {p.time && <span className="font-mono text-[11px] text-(--k-faint)">{p.time}</span>}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium text-(--k-text)">{p.client}</span>
          {p.live && (
            <span className="inline-flex items-center gap-1 rounded-full bg-(--k-accent-soft) px-1.5 py-0.5 text-[10px] font-semibold text-(--k-accent) uppercase">
              <span className="size-1.5 animate-pulse rounded-full bg-(--k-accent)" /> en direct
            </span>
          )}
        </div>
        <div className="truncate text-xs text-(--k-muted)">
          {p.equipment ? `${p.equipment} · ` : ""}
          <span className="text-(--k-text)/80">{p.predictedFault}</span>
        </div>
      </div>
      <div className="flex w-20 shrink-0 flex-col items-end gap-1" title="Confiance du modèle de diagnostic">
        <span className="font-mono text-xs text-(--k-text) tabular-nums">{pct} %</span>
        <div className="h-1 w-16 overflow-hidden rounded-full bg-(--k-surface3)">
          <div className={cx("h-full rounded-full", confCls)} style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div className="w-24 shrink-0 text-right">
        <StatusPill status={p.status} />
        {p.technician && <div className="mt-1 truncate text-[11px] text-(--k-faint)">{p.technician}</div>}
      </div>
    </>
  );
  const cls = cx(
    "flex w-full items-center gap-3 border-b border-(--k-border) px-3 py-2.5 text-left transition-colors",
    p.selected ? "bg-(--k-surface2) shadow-[inset_2px_0_0_var(--k-accent)]" : "hover:bg-(--k-surface2)/60",
  );
  return p.onSelect ? (
    <button type="button" className={cls} onClick={p.onSelect} aria-pressed={p.selected}>
      {content}
    </button>
  ) : (
    <div className={cls}>{content}</div>
  );
}

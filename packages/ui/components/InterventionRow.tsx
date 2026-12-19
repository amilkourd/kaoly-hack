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
  /** 0..1 ; null / absent = pas de prédiction, la jauge est masquée. */
  confidence?: number | null;
  status: InterventionStatus;
  live?: boolean;
  time?: string;
  technician?: string;
  selected?: boolean;
  onSelect?: () => void;
};

/** Ligne de file — sans référence directe : sobre, mêmes surfaces et même typo que le reste. */
export function InterventionRow(p: InterventionRowProps) {
  const pct = typeof p.confidence === "number" ? Math.round(p.confidence * 100) : null;
  const content = (
    <>
      <div className="flex w-[46px] shrink-0 flex-col items-start gap-1.5">
        {p.time && <span className="text-[13px] leading-none text-(--k-text) tabular-nums">{p.time}</span>}
        <SiteBadge site={p.site} compact />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-[15px] leading-tight font-medium text-(--k-text)">{p.client}</span>
          {p.live && (
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[12px] leading-none text-(--k-accent-ink)">
              <span className="size-[7px] rounded-full bg-(--k-accent)" /> Live
            </span>
          )}
        </div>
        <div className="mt-1 truncate text-[13px] leading-tight text-(--k-muted)">
          {p.predictedFault}
          {p.equipment ? ` · ${p.equipment}` : ""}
        </div>
      </div>
      {pct !== null && (
        <div className="flex w-[44px] shrink-0 flex-col items-end gap-1.5" title="Diagnostic model confidence">
          <span className="text-[13px] leading-none text-(--k-text) tabular-nums">{pct} %</span>
          <span className="block h-[3px] w-full overflow-hidden rounded-full bg-(--k-text)/10">
            <span className="block h-full rounded-full bg-(--k-text)" style={{ width: `${pct}%` }} />
          </span>
        </div>
      )}
      <div className="flex min-w-[88px] shrink-0 flex-col items-end gap-1">
        <StatusPill status={p.status} />
        {p.technician && <span className="max-w-full truncate text-[12px] leading-none text-(--k-muted)">{p.technician}</span>}
      </div>
    </>
  );
  const cls = cx(
    "flex w-full items-center gap-3.5 px-[18px] py-[13px] text-left outline-none backdrop-blur-2xl transition-colors first:rounded-t-[20px] last:rounded-b-[20px] focus-visible:ring-2 focus-visible:ring-(--k-text)/40 focus-visible:ring-inset",
    p.selected ? "bg-(--k-glass-strong)" : "bg-(--k-glass)",
    p.onSelect && !p.selected && "hover:bg-white/60",
  );
  return p.onSelect ? (
    <button type="button" className={cls} onClick={p.onSelect} aria-pressed={p.selected}>
      {content}
    </button>
  ) : (
    <div className={cls}>{content}</div>
  );
}

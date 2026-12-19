"use client";
import { useState } from "react";
import type { InterventionStatus, Site } from "../types";
import { cx } from "./cx";

export type PlanningTechnician = { id: string; name: string; site: Site };
export type PlanningBlock = {
  id: string;
  technicianId: string;
  /** Index du créneau de début et nombre de créneaux. */
  start: number;
  span: number;
  label: string;
  status: InterventionStatus;
};

export type PlanningGridProps = {
  technicians: PlanningTechnician[];
  /** Libellés des créneaux, ex. ["8h","9h",…]. */
  slots: string[];
  blocks: PlanningBlock[];
  /** Appelé au dépôt d'un bloc ; sans ce callback, le glisser-déposer est désactivé. */
  onMove?: (blockId: string, technicianId: string, start: number) => void;
  className?: string;
};

const STATUS_BG: Record<InterventionStatus, string> = {
  nouveau: "bg-(--k-text)/[0.07] text-(--k-text)",
  a_valider: "bg-(--k-night) text-white",
  planifie: "bg-(--k-text)/[0.12] text-(--k-text)",
  en_cours: "bg-(--k-accent) text-(--k-night)",
  termine: "bg-(--k-text)/[0.05] text-(--k-muted)",
  probleme: "bg-(--k-danger) text-white",
};

export function PlanningGrid({ technicians, slots, blocks, onMove, className }: PlanningGridProps) {
  const [over, setOver] = useState<string | null>(null);
  const cols = `160px repeat(${slots.length}, minmax(56px, 1fr))`;
  return (
    <div className={cx("overflow-auto rounded-[20px] bg-(--k-glass) backdrop-blur-2xl", className)}>
      <div className="grid min-w-max text-xs" style={{ gridTemplateColumns: cols }}>
        <div className="sticky left-0 z-10 border-b border-(--k-border) bg-(--k-surface) px-4 py-2.5 text-(--k-muted)">Technician</div>
        {slots.map((s) => (
          <div key={s} className="border-b border-l border-(--k-border) px-2 py-2.5 text-(--k-muted) tabular-nums">{s}</div>
        ))}
        {technicians.map((t) => (
          <div key={t.id} className="contents">
            <div className="sticky left-0 z-10 flex items-center gap-2 border-b border-(--k-border) bg-(--k-surface) px-4 py-2">
              <span className="truncate text-(--k-text)">{t.name}</span>
              <span className={cx("ml-auto text-[9px] font-semibold tracking-[0.14em] uppercase", t.site === "paris" ? "text-(--k-paris)" : "text-(--k-lyon)")}>{t.site === "paris" ? "PAR" : "LYO"}</span>
            </div>
            <div className="relative border-b border-(--k-border)" style={{ gridColumn: `span ${slots.length}`, display: "grid", gridTemplateColumns: `repeat(${slots.length}, minmax(56px, 1fr))` }}>
              {slots.map((_, i) => {
                const k = `${t.id}:${i}`;
                return (
                  <div
                    key={k}
                    className={cx("h-11 border-l border-(--k-border)/60", over === k && "bg-(--k-accent-soft)")}
                    onDragOver={onMove ? (e) => { e.preventDefault(); setOver(k); } : undefined}
                    onDragLeave={onMove ? () => setOver((o) => (o === k ? null : o)) : undefined}
                    onDrop={onMove ? (e) => { e.preventDefault(); setOver(null); onMove(e.dataTransfer.getData("text/plain"), t.id, i); } : undefined}
                  />
                );
              })}
              {blocks.filter((b) => b.technicianId === t.id).map((b) => (
                <div
                  key={b.id}
                  draggable={!!onMove}
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", b.id)}
                  className={cx("absolute top-1.5 bottom-1.5 flex items-center truncate rounded-full px-3 text-[12px] font-medium", STATUS_BG[b.status], onMove && "cursor-grab active:cursor-grabbing")}
                  style={{ left: `calc(${(b.start / slots.length) * 100}% + 2px)`, width: `calc(${(b.span / slots.length) * 100}% - 4px)`, pointerEvents: over ? "none" : undefined }}
                  title={b.label}
                >
                  {b.label}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

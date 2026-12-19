"use client";
import type { InterventionStatus, Site } from "../types";
import { SiteBadge } from "./SiteBadge";
import { StatusPill } from "./StatusPill";
import { cx } from "./cx";

export type InterventionRowProps = {
  client: string;
  site: Site;
  /** Équipement : en info-bulle (la ligne reste légère). */
  equipment?: string;
  /** Libellé HUMAIN de la panne supposée, ex. « Possible cause · refrigerant leak ». Jamais un code seul. */
  predictedFault: string;
  /** 0..1 ; null / absent = pas de prédiction, le pourcentage est masqué. */
  confidence?: number | null;
  status: InterventionStatus;
  /** Libellé humain du statut, si plus précis que le libellé par défaut. */
  statusLabel?: string;
  /** Code technique (référence d'intervention, code de panne) : secondaire, en info-bulle seulement. */
  code?: string;
  live?: boolean;
  time?: string;
  /** Technicien : en info-bulle. */
  technician?: string;
  selected?: boolean;
  onSelect?: () => void;
};

/** Ligne de file — sans référence directe : sobre. Deux lignes de texte et un statut ; la confiance suit la cause supposée, le reste est en info-bulle. */
export function InterventionRow(p: InterventionRowProps) {
  const pct = typeof p.confidence === "number" ? Math.round(p.confidence * 100) : null;
  const tip = [p.equipment, p.technician, p.code].filter(Boolean).join(" · ") || undefined;
  const content = (
    <>
      <div className="flex w-[52px] shrink-0 flex-col items-start gap-2">
        {p.time && <span className="text-[15px] leading-none text-(--k-text) tabular-nums">{p.time}</span>}
        <SiteBadge site={p.site} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2.5">
          <span className="truncate text-[16px] leading-tight font-medium text-(--k-text)">{p.client}</span>
          {p.live && <span className="size-[8px] shrink-0 rounded-full bg-(--k-accent)" role="img" aria-label="Live" title="Live" />}
        </div>
        <div className="mt-1.5 flex items-baseline text-[14px] leading-tight text-(--k-muted)">
          <span className="truncate">{p.predictedFault}</span>
          {pct !== null && <span className="shrink-0 tabular-nums" title="Diagnostic model confidence">&nbsp;· {pct} %</span>}
        </div>
      </div>
      <StatusPill status={p.status} label={p.statusLabel} className="shrink-0" />
    </>
  );
  const cls = cx(
    "flex w-full items-center gap-4 px-5 py-4 text-left outline-none backdrop-blur-2xl transition-colors first:rounded-t-[20px] last:rounded-b-[20px] focus-visible:ring-2 focus-visible:ring-(--k-text)/40 focus-visible:ring-inset",
    p.selected ? "bg-(--k-glass-strong)" : "bg-(--k-glass)",
    p.onSelect && !p.selected && "hover:bg-white/60",
  );
  return p.onSelect ? (
    <button type="button" title={tip} className={cls} onClick={p.onSelect} aria-pressed={p.selected}>
      {content}
    </button>
  ) : (
    <div title={tip} className={cls}>{content}</div>
  );
}

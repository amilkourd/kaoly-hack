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

/**
 * Ligne de file : heure, client, un état. Rien d'autre en surface (retour d'Amil : « des data pour rien »).
 * La ville suit le client en discret ; cause supposée, confiance, équipement, technicien et code sont en info-bulle
 * et dans la fiche ouverte.
 */
export function InterventionRow(p: InterventionRowProps) {
  const pct = typeof p.confidence === "number" ? Math.round(p.confidence * 100) : null;
  const tip = [pct !== null ? `${p.predictedFault} · ${pct} %` : p.predictedFault, p.equipment, p.technician, p.code].filter(Boolean).join(" · ") || undefined;
  const content = (
    <>
      {p.time && <span className="w-[48px] shrink-0 text-[15px] leading-none text-(--k-muted) tabular-nums">{p.time}</span>}
      <span className="flex min-w-0 flex-1 items-center gap-2.5">
        <span className="truncate text-[16px] leading-tight font-medium text-(--k-text)">{p.client}</span>
        {p.live && <span className="size-[8px] shrink-0 rounded-full bg-(--k-accent)" role="img" aria-label="Live" title="Live" />}
        <SiteBadge site={p.site} className="shrink-0" />
      </span>
      <StatusPill status={p.status} label={p.statusLabel} className="shrink-0" />
    </>
  );
  const cls = cx(
    "flex h-[60px] w-full items-center gap-4 px-5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-(--k-text)/40 focus-visible:ring-inset",
    p.selected ? "bg-(--k-surface)" : "bg-(--k-glass)",
    p.onSelect && !p.selected && "hover:bg-(--k-surface)",
  );
  return p.onSelect ? (
    <button type="button" title={tip} className={cls} onClick={p.onSelect} aria-pressed={p.selected}>
      {content}
    </button>
  ) : (
    <div title={tip} className={cls}>{content}</div>
  );
}

"use client";
import type { ReactNode } from "react";
import type { InterventionStatus, Site } from "../types";
import { IconArrowUpRight } from "../icons";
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
  /** 0..1 : avancement RÉEL (étapes faites / total). La barre n'apparaît que si la valeur est fournie. */
  progress?: number | null;
  /** Contenu incrusté dans la carte (ex. `RouteCard` du technicien en route). */
  footer?: ReactNode;
  /** Pastille ronde à gauche du nom. Par défaut : les initiales du client. */
  avatar?: ReactNode;
};

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");

/** Barre d'avancement hachurée (bas de carte de R8) : partie faite hachurée, reste plein et pâle. */
export function StepProgress({ value, label = "Progress", className }: { value: number; label?: string; className?: string }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)} className={cx("flex h-[18px] gap-1.5", className)}>
      {v > 0 && (
        <span
          className="h-full min-w-[18px] rounded-full bg-(--k-accent-soft)"
          style={{ width: `${(v * 100).toFixed(1)}%`, backgroundImage: "repeating-linear-gradient(115deg, var(--k-accent) 0 2px, transparent 2px 7px)" }}
        />
      )}
      {v < 1 && <span className="h-full min-w-[18px] flex-1 rounded-full bg-(--k-surface2)" />}
    </div>
  );
}

/**
 * Carte de la pile (anatomie de R8) : pastille ronde + nom du client en gris, bouton rond ↗ qui ouvre la fiche,
 * puis un titre en gras (la panne en mots humains), puis une ligne grise (heure, ville, état). Rien d'autre :
 * équipement, technicien, confiance et code sont en info-bulle et dans la fiche.
 */
export function InterventionRow(p: InterventionRowProps) {
  const pct = typeof p.confidence === "number" ? Math.round(p.confidence * 100) : null;
  const tip = [p.equipment, p.technician, pct !== null ? `${pct} %` : null, p.code].filter(Boolean).join(" · ") || undefined;
  return (
    <div
      role="listitem"
      title={tip}
      onClick={p.onSelect}
      className={cx("flex min-w-0 shrink-0 flex-col rounded-[32px] bg-(--k-glass) p-7 text-(--k-text) shadow-(--k-shadow)", p.onSelect && "cursor-pointer")}
    >
      <div className="flex items-center gap-3.5">
        <span className="flex size-[46px] shrink-0 items-center justify-center rounded-full bg-(--k-surface2) text-[15px] font-semibold text-(--k-text)" aria-hidden>
          {p.avatar ?? initials(p.client)}
        </span>
        <span className="line-clamp-2 min-w-0 flex-1 text-[16px] leading-[1.3] text-(--k-muted)">{p.client}</span>
        {p.live && <span className="size-[8px] shrink-0 rounded-full bg-(--k-accent)" role="img" aria-label="Live" title="Live" />}
        {p.onSelect && (
          <button
            type="button"
            aria-label={`Open ${p.client}`}
            aria-pressed={p.selected}
            onClick={(e) => { e.stopPropagation(); p.onSelect?.(); }}
            className={cx(
              "flex size-[44px] shrink-0 items-center justify-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-(--k-text)/40 focus-visible:ring-offset-2",
              p.selected ? "bg-(--k-rail) text-white" : "border border-(--k-border) bg-(--k-glass) text-(--k-text) hover:bg-(--k-surface)",
            )}
          >
            <IconArrowUpRight size={20} />
          </button>
        )}
      </div>
      <div className="mt-5 font-display text-[21px] leading-[1.2] font-semibold tracking-[-0.015em]">{p.predictedFault || p.equipment || "Request"}</div>
      <div className="mt-2.5 flex items-center gap-2 text-[15px] leading-none text-(--k-muted)">
        {p.time && <span className="tabular-nums">{p.time}</span>}
        {p.time && <span aria-hidden>·</span>}
        <SiteBadge site={p.site} className="text-[15px]!" />
        <StatusPill status={p.status} label={p.statusLabel} className="ml-auto shrink-0" />
      </div>
      {p.footer && <div className="mt-5">{p.footer}</div>}
      {typeof p.progress === "number" && <StepProgress value={p.progress} className="mt-5" />}
    </div>
  );
}

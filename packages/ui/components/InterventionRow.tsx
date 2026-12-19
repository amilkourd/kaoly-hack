"use client";
import type { ReactNode } from "react";
import type { InterventionStatus, Site } from "../types";
import { IconAlert, IconArrowUpRight, IconCheck } from "../icons";
import { Avatar, InitialsDisc } from "./Avatar";
import { FaultIcon, type FaultKey } from "./FaultIcon";
import { cx } from "./cx";

export type RowPerson = { id: string; name: string; src?: string | null };

export type InterventionRowProps = {
  client: string;
  site: Site;
  /** Équipement : en info-bulle (la carte reste légère). */
  equipment?: string;
  /** Libellé HUMAIN de la panne, ex. « Cold room not cooling ». Jamais un code seul. C'est le titre de la carte. */
  predictedFault: string;
  /** 0..1 ; null / absent = pas de prédiction. En info-bulle seulement. */
  confidence?: number | null;
  status: InterventionStatus;
  /** Libellé humain du statut : info-bulle de l'icône d'état. */
  statusLabel?: string;
  /** Code technique (référence, code de panne) : en info-bulle seulement. */
  code?: string;
  live?: boolean;
  /** Créneau déjà mis en forme (« 08:00 – 10:00 ») : la seule ligne grise de la carte. */
  time?: string;
  /**
   * Technicien affecté. Objet `{ id, name }` : son avatar et son nom (deux lignes, gris) ouvrent la carte, comme dans R8.
   * Chaîne (ancien usage) : en info-bulle. Absent : la pastille et le nom du client.
   */
  technician?: string | RowPerson | null;
  /** Famille de panne : une icône au trait dans une pastille teintée (voir `FaultIcon`). */
  fault?: FaultKey | null;
  selected?: boolean;
  onSelect?: () => void;
  /** Bouton rond ↗ : ouvre la fiche complète. Par défaut, il fait la même chose que le clic sur la carte. */
  onOpen?: () => void;
  /** 0..1 : avancement RÉEL (étapes faites / total). La barre n'apparaît que si la valeur est fournie. */
  progress?: number | null;
  /** Contenu incrusté dans la carte (ex. `RouteCard` du technicien en route). */
  footer?: ReactNode;
  /** Remplace la pastille de gauche. */
  avatar?: ReactNode;
};

/** Barre d'avancement des concepts : une seule piste arrondie, partie faite hachurée en vert, reste vert très pâle. */
export function StepProgress({ value, label = "Progress", className }: { value: number; label?: string; className?: string }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v * 100)} className={cx("h-[14px] overflow-hidden rounded-full bg-(--k-green-pale)", className)}>
      {v > 0 && (
        <span
          className="block h-full rounded-full bg-(--k-green-soft)"
          style={{ width: `${(v * 100).toFixed(1)}%`, minWidth: 14, backgroundImage: "repeating-linear-gradient(115deg, var(--k-green) 0 2px, transparent 2px 8px)" }}
        />
      )}
    </div>
  );
}

/**
 * Carte de la pile, à l'identique du concept Console : avatar rond + prénom et nom sur deux lignes en gris, bouton rond ↗,
 * le titre en gras (la panne en mots), UNE ligne grise (le créneau). Rien d'autre : pas de pastille d'état ni de ville ;
 * l'état n'est qu'une icône quand elle se comprend seule (✓ terminé, alerte). Le reste est en info-bulle et derrière ↗.
 */
export function InterventionRow(p: InterventionRowProps) {
  const tech = p.technician && typeof p.technician === "object" ? p.technician : null;
  const pct = typeof p.confidence === "number" ? Math.round(p.confidence * 100) : null;
  const tip = [tech ? p.client : null, p.equipment, typeof p.technician === "string" ? p.technician : null, pct !== null ? `${pct} %` : null, p.code].filter(Boolean).join(" · ") || undefined;
  const who = tech ? tech.name : p.client;
  const [first, ...rest] = who.trim().split(/\s+/);
  const open = p.onOpen ?? p.onSelect;
  return (
    <div
      role="listitem"
      title={tip}
      onClick={p.onSelect}
      className={cx("flex min-w-0 shrink-0 flex-col rounded-[26px] bg-(--k-glass) px-6 py-5 text-(--k-text) shadow-(--k-shadow)", p.onSelect && "cursor-pointer")}
    >
      <div className="flex items-center gap-4">
        {p.avatar ?? (tech ? <Avatar seed={tech.id} name={tech.name} src={tech.src} size={50} /> : <InitialsDisc name={p.client} size={50} />)}
        <span className="min-w-0 flex-1 text-[15px] leading-[1.35] text-(--k-muted)">
          {tech ? (
            <>
              <span className="block truncate">{first}</span>
              {rest.length > 0 && <span className="block truncate">{rest.join(" ")}</span>}
            </>
          ) : (
            <span className="block truncate">{who}</span>
          )}
        </span>
        {p.live && <span className="size-[9px] shrink-0 rounded-full bg-(--k-accent)" role="img" aria-label="Live" title="Live" />}
        {open && (
          <button
            type="button"
            aria-label={`Open ${p.client}`}
            aria-pressed={p.onOpen ? undefined : p.selected}
            onClick={(e) => { e.stopPropagation(); open(); }}
            className={cx(
              "flex size-[44px] shrink-0 items-center justify-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-(--k-text)/40 focus-visible:ring-offset-2",
              p.selected ? "bg-(--k-rail) text-white" : "border border-(--k-border) bg-(--k-glass) text-(--k-text) hover:bg-(--k-surface)",
            )}
          >
            <IconArrowUpRight size={20} />
          </button>
        )}
      </div>
      <div className="mt-3 flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <div className="font-display text-[20px] leading-[1.25] font-semibold tracking-[-0.01em]">{p.predictedFault || p.equipment || "Request"}</div>
          {(p.time || p.status === "termine" || p.status === "probleme") && (
            <div className="mt-1.5 flex items-center gap-2 text-[15px] leading-none text-(--k-faint)">
              {p.time && <span className="tabular-nums">{p.time}</span>}
              {p.status === "termine" && <span role="img" aria-label={p.statusLabel ?? "Done"} title={p.statusLabel ?? "Done"} className="text-(--k-green-ink)"><IconCheck size={17} /></span>}
              {p.status === "probleme" && <span role="img" aria-label={p.statusLabel ?? "Issue"} title={p.statusLabel ?? "Issue"} className="text-(--k-danger)"><IconAlert size={17} /></span>}
            </div>
          )}
        </div>
        {p.fault && <FaultIcon kind={p.fault} size={44} />}
      </div>
      {p.footer && <div className="mt-4">{p.footer}</div>}
      {typeof p.progress === "number" && <StepProgress value={p.progress} className="mt-4" />}
    </div>
  );
}

import type { ReactNode } from "react";
import { IconCall, IconClock, IconEquipment, IconHistory, IconInfo, IconJob, IconPin, IconThermometer } from "../icons";
import { StatBar } from "./StatBar";
import { cx } from "./cx";

export type ContextChip = {
  kind: "intervention" | "machine" | "historique" | "appel" | "heure" | "lieu" | "meteo" | "autre";
  label: string;
  value: string;
};

const ICON: Record<ContextChip["kind"], (p: { size?: number }) => ReactNode> = {
  intervention: IconJob,
  machine: IconEquipment,
  historique: IconHistory,
  appel: IconCall,
  heure: IconClock,
  lieu: IconPin,
  meteo: IconThermometer,
  autre: IconInfo,
};

export type ContextChipsProps = { chips: ContextChip[]; className?: string; /** Sur une image : pilules de verre (R4 « 198 frosties »). */ overlay?: boolean };

/**
 * Contexte d'un média. Par défaut : la barre pilule de stats de R4 (icône fine + valeur).
 * `overlay` : pilules de verre individuelles à poser sur l'image.
 */
export function ContextChips({ chips, className, overlay }: ContextChipsProps) {
  if (chips.length === 0) return null;
  if (!overlay) {
    return (
      <StatBar
        className={className}
        items={chips.map((c) => {
          const I = ICON[c.kind];
          return { icon: <I size={20} />, value: c.kind === "autre" ? `${c.label} ${c.value}` : c.value, title: c.label };
        })}
      />
    );
  }
  return (
    <div className={cx("flex flex-wrap justify-end gap-1.5", className)}>
      {chips.map((c, i) => {
        const I = ICON[c.kind];
        return (
          <span key={i} title={c.label} className="inline-flex h-[32px] items-center gap-1.5 rounded-full border border-white/30 bg-black/25 px-3 text-[14px] font-medium text-white backdrop-blur-md">
            <I size={17} />
            {c.value}
          </span>
        );
      })}
    </div>
  );
}

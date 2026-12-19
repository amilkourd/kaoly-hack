import type { ReactNode } from "react";
import { IconFaultCooling, IconFaultDoor, IconFaultElectrical, IconFaultHeating, IconFaultIce, IconFaultLeak, IconFaultMechanical, IconFaultOther } from "../icons";
import { cx } from "./cx";

export type FaultKey = "cooling" | "ice" | "leak" | "electrical" | "heating" | "door" | "mechanical" | "other";
export type DiscTone = "blue" | "peach" | "green" | "grey" | "white" | "night";

const TONES: Record<DiscTone, string> = {
  blue: "bg-(--k-blue-soft) text-(--k-blue-ink)",
  peach: "bg-(--k-peach) text-(--k-peach-ink)",
  green: "bg-(--k-green-soft) text-(--k-green-ink)",
  grey: "bg-(--k-surface2) text-(--k-text)",
  white: "bg-(--k-glass) text-(--k-text) shadow-(--k-shadow)",
  night: "bg-(--k-rail) text-white",
};

/** Pastille ronde teintée qui porte une icône au trait (concepts : ronds des cartes de sources). */
export function IconDisc({ children, tone = "blue", size = 46, title, className }: { children: ReactNode; tone?: DiscTone; size?: number; title?: string; className?: string }) {
  return (
    <span role={title ? "img" : undefined} aria-label={title} title={title} className={cx("flex shrink-0 items-center justify-center rounded-full", TONES[tone], className)} style={{ width: size, height: size }}>
      {children}
    </span>
  );
}

const FAULTS: Record<FaultKey, { Icon: typeof IconFaultCooling; tone: DiscTone; label: string }> = {
  cooling: { Icon: IconFaultCooling, tone: "blue", label: "Cooling" },
  ice: { Icon: IconFaultIce, tone: "blue", label: "Ice machine" },
  leak: { Icon: IconFaultLeak, tone: "blue", label: "Water leak" },
  electrical: { Icon: IconFaultElectrical, tone: "peach", label: "Electrical" },
  heating: { Icon: IconFaultHeating, tone: "peach", label: "Heating" },
  door: { Icon: IconFaultDoor, tone: "green", label: "Door" },
  mechanical: { Icon: IconFaultMechanical, tone: "green", label: "Mechanical" },
  other: { Icon: IconFaultOther, tone: "grey", label: "Other" },
};

export const FAULT_LABELS_EN: Record<FaultKey, string> = Object.fromEntries(Object.entries(FAULTS).map(([k, v]) => [k, v.label])) as Record<FaultKey, string>;

/**
 * Type de panne ou de machine : UNE icône au trait dans une pastille ronde teintée (bleu très clair = froid et eau,
 * pêche = électrique et chaud, vert pâle = porte et mécanique). Le mot n'est pas écrit : il est en info-bulle.
 */
export function FaultIcon({ kind, size = 46, tone, className }: { kind: FaultKey; size?: number; tone?: DiscTone; className?: string }) {
  const f = FAULTS[kind] ?? FAULTS.other;
  return (
    <IconDisc tone={tone ?? f.tone} size={size} title={f.label} className={className}>
      <f.Icon size={Math.round(size * 0.46)} />
    </IconDisc>
  );
}

const RULES: [FaultKey, RegExp][] = [
  ["ice", /gla[cç]on|ice ?(machine|maker)|machine [àa] glace/i],
  ["leak", /fuite d'eau|water leak|eau |[ée]coulement|condensat|drain|inond/i],
  ["door", /porte|door|joint|charni[èe]re|gasket|hinge/i],
  ["electrical", /[ée]lectri|electri|disjonct|carte|alimentation|court-circuit|breaker|power|tension|afficheur/i],
  ["heating", /chaud|heat|four|surchauffe|overheat|d[ée]givrage|defrost|r[ée]sistance/i],
  ["mechanical", /m[ée]cani|mechani|moteur|motor|ventilateur|fan|compresseur|compressor|bruit|noise|vibration|courroie/i],
  ["cooling", /froid|cool|frigo|fridge|cold|temp[ée]rature|fluide|refriger|r[ée]frig|gaz|givre|icing|frost|chambre|vitrine|cong[ée]l|freez/i],
];

/**
 * Famille de panne déduite d'un texte RÉEL (code de panne, libellé, type de machine, phrase du client), par mots-clés
 * français et anglais. Aucune donnée ici : sans correspondance, « other ».
 */
export function faultKeyOf(...texts: (string | null | undefined)[]): FaultKey {
  const t = texts.filter(Boolean).join(" ");
  if (!t) return "other";
  for (const [k, re] of RULES) if (re.test(t)) return k;
  return "other";
}

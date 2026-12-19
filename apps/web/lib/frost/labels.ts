/**
 * One table for everything a screen says about a fault or a machine: icon key + short English label.
 * The 14 fault codes are those of CODES_PANNE (@kaoly/shared). The case data has no official labels:
 * the names translate what the backend inferred from the most frequent customer reports per code.
 */
import { CODES_PANNE } from "@kaoly/shared";

/** Icon keys rendered by FaultIcon (@kaoly/ui). Nothing on screen is an emoji. */
export type FaultIconKey = "cooling" | "ice" | "leak" | "electrical" | "heating" | "door" | "mechanical" | "other";
export type Label = { icon: FaultIconKey; label: string };

export const FAULTS: Record<string, Label> = {
  "FROID-01": { icon: "cooling", label: "Not cooling" },
  "FROID-02": { icon: "cooling", label: "Temperature alarm" },
  "FROID-03": { icon: "ice", label: "Iced up" },
  "FROID-04": { icon: "mechanical", label: "Noisy fan" },
  "FROID-05": { icon: "leak", label: "Water leak (cooling)" },
  "ELEC-01": { icon: "electrical", label: "Electrical" },
  "GLACE-01": { icon: "ice", label: "Ice machine stopped" },
  "GLACE-02": { icon: "ice", label: "Bad ice" },
  "EAU-01": { icon: "leak", label: "Water leak" },
  "EAU-02": { icon: "leak", label: "Not draining" },
  "CHAUD-01": { icon: "heating", label: "Not heating" },
  "MECA-01": { icon: "door", label: "Door" },
  "MECA-02": { icon: "mechanical", label: "Noise or vibration" },
  AUTRE: { icon: "other", label: "Other" },
};

/** Equipment types of the case data (French in the base), short English label on screen. */
export const MACHINES: Record<string, Label> = {
  "Armoire réfrigérée": { icon: "cooling", label: "Fridge" },
  "Vitrine réfrigérée": { icon: "cooling", label: "Display fridge" },
  "Chambre froide positive": { icon: "cooling", label: "Cold room" },
  "Chambre froide négative": { icon: "cooling", label: "Freezer room" },
  "Saladette / table réfrigérée": { icon: "cooling", label: "Prep fridge" },
  "Lave-vaisselle à capot": { icon: "leak", label: "Dishwasher" },
  "Machine à glaçons": { icon: "ice", label: "Ice machine" },
  "Four mixte": { icon: "heating", label: "Combi oven" },
  "Groupe de condensation": { icon: "cooling", label: "Condensing unit" },
  "Hotte d'extraction": { icon: "mechanical", label: "Extraction hood" },
  "Fourneau / plaque": { icon: "heating", label: "Range" },
  "Cellule de refroidissement": { icon: "cooling", label: "Blast chiller" },
};

const OTHER: Label = { icon: "other", label: "Other" };
const UNKNOWN_MACHINE: Label = { icon: "mechanical", label: "Equipment" };

/** Every code of @kaoly/shared has an entry (checked at load, never silently missing). */
for (const code of Object.keys(CODES_PANNE)) if (!FAULTS[code]) FAULTS[code] = OTHER;

export const fault = (code: string | null | undefined): Label | null => (code ? FAULTS[code] ?? OTHER : null);
export const machine = (type: string | null | undefined): Label | null => (type ? MACHINES[type] ?? { ...UNKNOWN_MACHINE, label: type } : null);

/**
 * What a card or a record is about, in that order of truth:
 * confirmed on site (technician) › possible cause (model) › machine type › nothing.
 */
export type Issue = Label & { kind: "confirmed" | "possible" | "machine" | "unknown"; code: string | null; confidence: number | null };

export function issueOf(x: { confirmedCode?: string | null; predicted?: { label: string; confidence: number } | null; machineType?: string | null; freeText?: string | null }): Issue {
  if (x.confirmedCode) return { ...fault(x.confirmedCode)!, kind: "confirmed", code: x.confirmedCode, confidence: null };
  if (x.predicted) return { ...fault(x.predicted.label)!, kind: "possible", code: x.predicted.label, confidence: x.predicted.confidence };
  const m = machine(x.machineType);
  if (m) return { ...m, kind: "machine", code: null, confidence: null };
  if (x.freeText) return { ...UNKNOWN_MACHINE, label: x.freeText, kind: "machine", code: null, confidence: null };
  return { ...UNKNOWN_MACHINE, label: "Request", kind: "unknown", code: null, confidence: null };
}

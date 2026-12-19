// Des mots et une icône à la place de chaque code. Les codes restent dans les données envoyées à la base,
// jamais à l'écran. Le cas ne fournit pas de table de libellés : ces noms sont déduits des symptômes clients
// associés à chaque code (packages/shared/constants.ts) — la mention figure une fois, dans la feuille d'information.
import {
  AirVent,
  BellRing,
  CircleSlash,
  CookingPot,
  DoorOpen,
  Droplet,
  Droplets,
  Ellipsis,
  Fan,
  Flame,
  GlassWater,
  Microwave,
  Refrigerator,
  Salad,
  Snowflake,
  ThermometerSnowflake,
  Vibrate,
  Warehouse,
  WashingMachine,
  Waves,
  Wind,
  Wrench,
  ZapOff,
  type LucideIcon,
} from 'lucide-react-native';
import type { ImageSourcePropType } from 'react-native';
import { FAULT_CODES } from './data';

export type Fault = { code: string; label: string; guess: string | null; icon: LucideIcon };

const WORDS: Record<string, Omit<Fault, 'code'>> = {
  'FROID-01': { label: 'Not cooling', guess: "Looks like it's not cooling", icon: ThermometerSnowflake },
  'FROID-02': { label: 'Temperature alarm', guess: 'Looks like a temperature alarm', icon: BellRing },
  'FROID-03': { label: 'Iced up', guess: 'Looks like an iced-up evaporator', icon: Snowflake },
  'FROID-04': { label: 'Noisy fan', guess: 'Looks like a noisy fan', icon: Fan },
  'FROID-05': { label: 'Dripping water', guess: 'Looks like dripping water', icon: Droplets },
  'ELEC-01': { label: 'No power', guess: 'Looks like a power failure', icon: ZapOff },
  'GLACE-01': { label: 'No ice', guess: 'Looks like the ice maker stopped', icon: CircleSlash },
  'GLACE-02': { label: 'Bad ice', guess: 'Looks like bad ice', icon: GlassWater },
  'EAU-01': { label: 'Water leak', guess: 'Looks like a water leak', icon: Droplet },
  'EAU-02': { label: 'Not draining', guess: "Looks like it's not draining", icon: Waves },
  'CHAUD-01': { label: 'Not heating', guess: "Looks like it's not heating", icon: Flame },
  'MECA-01': { label: "Door won't close", guess: "Looks like a door that won't close", icon: DoorOpen },
  'MECA-02': { label: 'Noise, vibration', guess: 'Looks like noise or vibration', icon: Vibrate },
  AUTRE: { label: 'Something else', guess: null, icon: Ellipsis },
};

/** Les 14 pannes, dans l'ordre de la base. */
export const FAULTS: Fault[] = FAULT_CODES.map((f) => ({ code: f.code, ...(WORDS[f.code] ?? { label: f.label, guess: null, icon: Ellipsis }) }));

export function faultOf(code: string | null | undefined): Fault | null {
  if (!code) return null;
  return FAULTS.find((f) => f.code === code) ?? null;
}

// `art` : une photo du type de machine, générée par IA (illustration du type, pas une photo du site — dit une fois dans la feuille d'information).
const MACHINES: Record<string, { words: string; icon: LucideIcon; art: ImageSourcePropType }> = {
  'Armoire réfrigérée': { words: 'Upright fridge', icon: Refrigerator, art: require('../../assets/machines/upright-fridge.jpg') },
  'Vitrine réfrigérée': { words: 'Display fridge', icon: Snowflake, art: require('../../assets/machines/display-fridge.jpg') },
  'Lave-vaisselle à capot': { words: 'Dishwasher', icon: WashingMachine, art: require('../../assets/machines/dishwasher.jpg') },
  'Saladette / table réfrigérée': { words: 'Prep fridge', icon: Salad, art: require('../../assets/machines/prep-fridge.jpg') },
  'Chambre froide positive': { words: 'Cold room', icon: Warehouse, art: require('../../assets/machines/cold-room.jpg') },
  'Chambre froide négative': { words: 'Freezer room', icon: ThermometerSnowflake, art: require('../../assets/machines/freezer-room.jpg') },
  'Machine à glaçons': { words: 'Ice maker', icon: GlassWater, art: require('../../assets/machines/ice-maker.jpg') },
  'Groupe de condensation': { words: 'Condensing unit', icon: Fan, art: require('../../assets/machines/condensing-unit.jpg') },
  'Four mixte': { words: 'Combi oven', icon: Microwave, art: require('../../assets/machines/combi-oven.jpg') },
  "Hotte d'extraction": { words: 'Extraction hood', icon: AirVent, art: require('../../assets/machines/extraction-hood.jpg') },
  'Fourneau / plaque': { words: 'Stove', icon: CookingPot, art: require('../../assets/machines/stove.jpg') },
  'Cellule de refroidissement': { words: 'Blast chiller', icon: Wind, art: require('../../assets/machines/blast-chiller.jpg') },
};

/** Type de machine en mots anglais ; une valeur inconnue reste telle qu'en base. */
export function machineWords(type: string | null | undefined, free?: string | null): string | null {
  if (type) return MACHINES[type]?.words ?? type;
  return free ?? null;
}

/** L'icône du type de machine (vignettes sans vidéo). */
export function machineIcon(type: string | null | undefined): LucideIcon {
  return (type && MACHINES[type]?.icon) || Wrench;
}

/** La photo du type de machine, ou rien si le type n'est pas connu. */
export function machineArt(type: string | null | undefined): ImageSourcePropType | null {
  return (type && MACHINES[type]?.art) || null;
}

/** Symptôme tel que le client l'a dit, sans le marqueur de test (les lignes de test portent un point coloré). */
export function customerWords(s: string | null | undefined): string | null {
  if (!s) return null;
  const t = s
    .replace(/^\s*\[?TEST\]?\s*[\w-]*\s*[—–]\s*/i, '')
    .replace(/^\s*\[TEST\]\s*/i, '')
    .trim();
  if (!t) return null;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function slotStart(creneau: string | null | undefined): string | null {
  return creneau ? creneau.slice(0, 5) : null;
}

/** « NOV 27: Last visit, door won't close » — uniquement à partir d'une vraie intervention passée. */
export function lastVisit(last: { date: string | null; code_panne: string | null } | null | undefined): { when: string | null; sentence: string } | null {
  if (!last) return null;
  const what = faultOf(last.code_panne)?.label;
  if (!what && !last.date) return null;
  return { when: shortDay(last.date), sentence: what ? `Last visit, ${what.charAt(0).toLowerCase()}${what.slice(1)}` : 'Last visit on this machine' };
}

/** Le compte rendu d'un technicien sans ses références (pièces, identifiants) : les mots restent, les codes partent. */
export function plainReport(s: string | null | undefined): string | null {
  if (!s) return null;
  const t = s
    .replace(/\b[A-Z]{2,}(?:-[A-Z0-9]+)+\b/g, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return t || null;
}

/** « Dec 2 », comme le « AUG 10 » de R6. */
export function shortDay(iso: string | null | undefined): string | null {
  if (!iso) return null;
  return new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

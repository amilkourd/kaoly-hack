// Des mots et une icône à la place de chaque code. Les codes restent dans les données envoyées à la base,
// jamais à l'écran. Le cas ne fournit pas de table de libellés : ces noms sont déduits des symptômes clients
// associés à chaque code (packages/shared/constants.ts) — la mention figure une fois, dans la feuille d'information.
import {
  BellRing,
  CircleSlash,
  DoorOpen,
  Droplet,
  Droplets,
  Ellipsis,
  Fan,
  Flame,
  GlassWater,
  Snowflake,
  ThermometerSnowflake,
  Vibrate,
  Waves,
  ZapOff,
  type LucideIcon,
} from 'lucide-react-native';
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

const MACHINES: Record<string, string> = {
  'Armoire réfrigérée': 'Upright fridge',
  'Vitrine réfrigérée': 'Display fridge',
  'Lave-vaisselle à capot': 'Dishwasher',
  'Saladette / table réfrigérée': 'Prep fridge',
  'Chambre froide positive': 'Cold room',
  'Chambre froide négative': 'Freezer room',
  'Machine à glaçons': 'Ice maker',
  'Groupe de condensation': 'Condensing unit',
  'Four mixte': 'Combi oven',
  "Hotte d'extraction": 'Extraction hood',
  'Fourneau / plaque': 'Stove',
  'Cellule de refroidissement': 'Blast chiller',
};

/** Type de machine en mots anglais ; une valeur inconnue reste telle qu'en base. */
export function machineWords(type: string | null | undefined, free?: string | null): string | null {
  if (type) return MACHINES[type] ?? type;
  return free ?? null;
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

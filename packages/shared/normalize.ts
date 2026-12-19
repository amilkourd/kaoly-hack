// Normaliseurs Paris (Sellsy / Sage, ISO, virgule) + Lyon (EBP, papier ressaisi, `;`, décimales FR).
// TypeScript « effaçable » uniquement : exécutable tel quel par Node 24 (import depuis supabase/seed).

export type SiteId = 'paris' | 'lyon';

const blank = (s: string | null | undefined): boolean => s == null || String(s).trim() === '';

/** '1 140,00' → 1140 ; '1140.0' → 1140 ; '' → null */
export function parseFrenchNumber(raw: string | null | undefined): number | null {
  if (blank(raw)) return null;
  const s = String(raw).replace(/[   ]/g, '').replace(',', '.').trim();
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** '02/12/24' | '02/12/2024' | '2024-12-02' (+ heure optionnelle) → 'YYYY-MM-DD[ HH:MM]' */
export function parseFrDate(raw: string | null | undefined): string | null {
  if (blank(raw)) return null;
  const s = String(raw).trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/);
  if (m) return m[4] ? `${m[1]}-${m[2]}-${m[3]} ${m[4].padStart(2, '0')}:${m[5]}` : `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})(?!\d)(?:\s+(\d{1,2})[:h](\d{2}))?/);
  if (!m) return null;
  const yyyy = m[3].length === 2 ? `20${m[3]}` : m[3];
  const d = `${yyyy}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return m[4] ? `${d} ${m[4].padStart(2, '0')}:${m[5]}` : d;
}

/** '1h16' → 76 ; '0h34' → 34 ; '58' → 58 */
export function parseLyonDuration(raw: string | null | undefined): number | null {
  if (blank(raw)) return null;
  const s = String(raw).trim().toLowerCase();
  const m = s.match(/^(\d+)\s*h\s*(\d{0,2})$/);
  if (m) return Number(m[1]) * 60 + (m[2] ? Number(m[2]) : 0);
  const n = parseFrenchNumber(s);
  return n == null ? null : Math.round(n);
}

export const normalizeSiret = (raw: string | null | undefined): string | null =>
  blank(raw) ? null : String(raw).replace(/\D/g, '') || null;

/** Téléphone → '0XXXXXXXXX' (accepte +33, 0033, espaces, points) */
export function normalizePhone(raw: string | null | undefined): string | null {
  if (blank(raw)) return null;
  let d = String(raw).replace(/\D/g, '');
  if (d.startsWith('0033')) d = '0' + d.slice(4);
  else if (d.startsWith('33') && d.length === 11) d = '0' + d.slice(2);
  return d || null;
}

const LYON_TYPE: Record<string, string> = {
  DEP: 'depannage', RETOUR: 'revisite', PREV: 'preventive',
  'CTRL FLUIDE': 'controle_etancheite', INSTAL: 'installation', VISITE: 'visite_devis',
};
export const normalizeLyonType = (t: string): string | null =>
  blank(t) ? null : LYON_TYPE[t.trim().toUpperCase()] ?? t.trim().toLowerCase();

const LYON_CANAL: Record<string, string> = {
  TEL: 'telephone', MAIL: 'email', WHATSAPP: 'whatsapp', COMM: 'commercial', WEB: 'portail',
};
export const normalizeLyonCanal = (c: string): string | null =>
  blank(c) ? null : LYON_CANAL[c.trim().toUpperCase()] ?? c.trim().toLowerCase();

/** 'CLIENT ABSENT' → 'client_absent' ; 'piece a commander' → 'piece_a_commander' */
export const snake = (s: string | null | undefined): string | null =>
  blank(s) ? null : String(s).trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '_');

export const agenceToSite = (agence: string): SiteId =>
  /v[ée]nissieux|lyon/i.test(agence) ? 'lyon' : 'paris';

/** Tranche '48-55 k€' → 51500 ; '> 120 k€' → 120000 */
export function trancheMidpoint(raw: string | null | undefined): number | null {
  if (blank(raw)) return null;
  const nums = String(raw).match(/\d+/g)?.map(Number) ?? [];
  if (nums.length >= 2) return ((nums[0] + nums[1]) / 2) * 1000;
  if (nums.length === 1) return nums[0] * 1000;
  return null;
}

const CUISINE = /four|lave|fourneau|plaque|hotte|friteuse|cuisson|salamandre|bain-marie|grill/i;
export const familleEquipement = (type: string | null | undefined): 'froid' | 'cuisine' | null =>
  blank(type) ? null : CUISINE.test(String(type)) ? 'cuisine' : 'froid';

export function specialiteFromPoste(poste: string): 'froid' | 'cuisine' | 'installation' | null {
  if (/cuisine/i.test(poste)) return 'cuisine';
  if (/monteur/i.test(poste)) return 'installation';
  if (/frigoriste|chef d'équipe technique/i.test(poste)) return 'froid';
  return null;
}
export const isTechPoste = (poste: string): boolean => specialiteFromPoste(poste) !== null;

export const ouiNon = (s: string | null | undefined): boolean | null =>
  blank(s) ? null : /^(oui|o|yes|true|1)$/i.test(String(s).trim());

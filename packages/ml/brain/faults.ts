/** Codes panne → mots (libellés de @kaoly/shared). Le Cerveau ne montre jamais un code brut au bureau ni à Kelvin. */
import { CODES_PANNE } from "@kaoly/shared";

export const faultWords = (code: string) => CODES_PANNE[code]?.toLowerCase() ?? code;
const CODE_RE = /\b(FROID|ELEC|GLACE|EAU|CHAUD|MECA)-\d{2}\b/g;

/** Remplace tout code panne d'un texte par son libellé. */
export function codesToWords(text: string): string {
  return text
    .replace(/\s*\(\s*(?:fault|code(?: panne)?|panne)?\s*((?:FROID|ELEC|GLACE|EAU|CHAUD|MECA)-\d{2})\s*\)/gi, "")
    .replace(CODE_RE, (c) => faultWords(c));
}

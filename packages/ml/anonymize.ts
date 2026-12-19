/**
 * anonymize(text) : remplace emails, téléphones, adresses, noms de personnes par des jetons.
 * Les jetons sont stables dans un même texte ([NOM_1], [TEL_1]…).
 */
const CIVILITES = "(?:M\\.|Mr|Mme|Mlle|Monsieur|Madame|Mademoiselle|Dr|Docteur|Me|Maître)";
const PRENOMS_COURANTS = [
  "jean", "pierre", "paul", "jacques", "michel", "philippe", "alain", "nicolas", "thomas", "julien", "david", "laurent",
  "marie", "sophie", "nathalie", "isabelle", "catherine", "sandrine", "julie", "camille", "claire", "anne", "christine",
  "karim", "mohamed", "ahmed", "fatima", "nadia", "rachid", "sami", "yasmine", "leila", "mehdi", "amine", "sarah",
  "lucas", "hugo", "louis", "emma", "lea", "chloe", "manon", "ines", "antoine", "maxime", "kevin", "romain", "olivier",
  "francois", "francoise", "patrick", "eric", "stephane", "sylvie", "valerie", "celine", "aurelie", "elodie", "marc",
  "bruno", "didier", "christophe", "frederic", "sebastien", "vincent", "guillaume", "benoit", "arnaud", "mathieu",
];

export type AnonymizeResult = { text: string; tokens: Record<string, string> };

export function anonymize(input: string): AnonymizeResult {
  const tokens: Record<string, string> = {};
  const counters: Record<string, number> = {};
  const seen = new Map<string, string>();
  const tok = (kind: string, value: string) => {
    const key = `${kind}|${value.trim().toLowerCase()}`;
    const ex = seen.get(key);
    if (ex) return ex;
    counters[kind] = (counters[kind] ?? 0) + 1;
    const t = `[${kind}_${counters[kind]}]`;
    seen.set(key, t);
    tokens[t] = value;
    return t;
  };
  let s = input;
  // Emails
  s = s.replace(/[A-Za-z0-9._%+-]+\s*(?:@|\(at\)|\[at\]| at )\s*[A-Za-z0-9.-]+\s*(?:\.|\(dot\)| dot )\s*[A-Za-z]{2,}/g, (m) => tok("EMAIL", m));
  // Téléphones FR (+33, 0033, 0X, séparateurs espace . - ou rien)
  s = s.replace(/(?:(?:\+|00)\s?33\s?\(?0?\)?|\b0)\s?[1-9](?:[\s.\-]?\d{2}){4}\b/g, (m) => tok("TEL", m));
  // Adresses : numéro + voie + nom (+ code postal ville éventuel)
  s = s.replace(
    /\b\d{1,4}\s?(?:bis|ter)?,?\s+(?:rue|av\.?|avenue|bd|boulevard|place|pl\.|all[ée]e|impasse|chemin|route|quai|cours|faubourg|fg|square|passage|villa|r\.)\s+(?:(?:de|du|des|la|le|l'|d')\s*)*[A-ZÀ-Ýa-zà-ÿ'\-]+(?:\s+[A-ZÀ-Ý][A-Za-zà-ÿ'\-]+)*(?:,?\s+\d{5}(?:\s+[A-ZÀ-Ýa-zà-ÿ'\-]+)?)?/gi,
    (m) => tok("ADRESSE", m),
  );
  // Code postal + ville isolés
  s = s.replace(/\b(?:75|69|92|93|94|91|77|78|95)\d{3}\s+[A-ZÀ-Ý][A-Za-zà-ÿ'\-]+/g, (m) => tok("ADRESSE", m));
  // Civilité + nom (1 à 2 mots capitalisés)
  s = s.replace(new RegExp(`\\b${CIVILITES}\\s+[A-ZÀ-Ý][A-Za-zà-ÿ'\\-]+(?:\\s+[A-ZÀ-Ý][A-Za-zà-ÿ'\\-]+)?`, "g"), (m) => tok("NOM", m));
  // Prénom courant (mot capitalisé présent dans la liste), puis absorption du nom de famille qui suit
  s = s.replace(/[A-ZÀ-Ý][a-zà-ÿ]+(?:-[A-ZÀ-Ý][a-zà-ÿ]+)?/g, (m) => {
    const f = m.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split("-")[0];
    return PRENOMS_COURANTS.includes(f) ? tok("NOM", m) : m;
  });
  s = s.replace(/(\[NOM_\d+\])\s+([A-ZÀ-Ý][A-ZÀ-Ýa-zà-ÿ'\-]+)/g, (_m, t: string, surname: string) => {
    tokens[t] = `${tokens[t]} ${surname}`;
    return t;
  });
  // NOM en capitales après un déclencheur (« chez », « c'est », « je suis »…)
  s = s.replace(
    /\b([Cc]hez|[Pp]art de|[Cc]'est|[Jj]e suis|[Aa]ppelle|[Rr]appeler|[Vv]oir|[Dd]emander)\s+([A-ZÀ-Ý]{2,}(?:\s+[A-ZÀ-Ý]{2,})?)\b/g,
    (_m, p: string, n: string) => `${p} ${tok("NOM", n)}`,
  );
  return { text: s, tokens };
}

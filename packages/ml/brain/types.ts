/** Contrat du Cerveau Brévane — docs/PRODUCT.md §3 bis. Ne pas changer sans l'orchestrateur. */
/** kelvin = agent vocal : `site` obligatoire, mêmes droits qu'un bureau du site, réponse courte à lire à voix haute. */
export type BrainRole = "ceo" | "bureau_paris" | "bureau_lyon" | "technicien" | "kelvin";
export type BrainSourceType = "intervention" | "report" | "call" | "field_media" | "decision" | "figure";

export type BrainSource = {
  id: string;
  type: BrainSourceType;
  title: string;
  date: string | null;
  site: string | null;
  snippet: string;
  interventionId?: string;
  equipementId?: string;
  mediaUrl?: string;
  href?: string;
  /** Similarité cosinus avec la question (absente pour les lectures directes et les chiffres). */
  similarity?: number;
};

export type AskRequest = {
  question: string;
  role: BrainRole;
  site?: "paris" | "lyon";
  interventionId?: string;
  equipementId?: string;
  clientId?: string;
};

export type AskResponse = {
  known: boolean;
  answer: string;
  lang: "fr" | "en";
  sources: BrainSource[];
  /** Couverture réelle de l'index au moment de la question. */
  coverage?: { indexed: number; total: number } | null;
};

export type ContextForResponse = {
  lastIntervention: {
    id: string;
    date: string | null;
    type: string | null;
    codePanne: string | null;
    summary: string | null;
  } | null;
  summary: string | null;
  sources: BrainSource[];
};

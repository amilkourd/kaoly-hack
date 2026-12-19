/**
 * 19 déc. 16 h 30 (R9, transparence) : mêmes couleurs, mais cadre, cartes, rail et pilules en VERRE CLAIR translucide
 * (fond blanc à 55 %, flou 24 px, liseré blanc 1 px) sur un dégradé un peu plus riche (taches floues bleu ciel, pêche, vert pâle).
 *
 * Thème Frost — couleurs PRÉLEVÉES AU PIXEL dans R8 et dans les trois concepts validés par Amil
 * (`design/references/concepts/concept-{console,cockpit,brain}.jpg`, 19 déc.) :
 * fond en dégradé pâle bleu ciel (haut gauche) → blanc cassé chaud / pêche, cadre blanc translucide, cartes blanc pur,
 * mini-carte pêche, barre hachurée verte, pastilles d'icône teintées (bleu très clair, pêche, vert pâle), ronds noirs.
 * Plus de turquoise sur le web : `accent` est le vert de la barre hachurée.
 * Les composants n'utilisent que les variables CSS `--k-*` (posées sur <html> par apps/web/app/layout.tsx via `themeVars`).
 * Les NOMS sont stables depuis le brouillon ; seules les valeurs ont changé, et des noms ont été ajoutés.
 */
export const tokens = {
  // R8 (dashboard_cartes-blanches-rail-ronds) : cadre presque blanc posé sur un fond très pâle, cartes blanches sans bordure.
  // `bg` = fond de page (blanc cassé) ; `backdrop` = dégradé à peine visible derrière le cadre ; `frame` = le cadre ; `tint` = mini-carte teintée.
  backdrop: "radial-gradient(42% 52% at 6% 4%, rgba(150,200,236,0.75) 0%, rgba(150,200,236,0) 100%), radial-gradient(46% 56% at 96% 96%, rgba(250,196,170,0.7) 0%, rgba(250,196,170,0) 100%), radial-gradient(30% 34% at 62% 30%, rgba(200,232,184,0.5) 0%, rgba(200,232,184,0) 100%), linear-gradient(160deg, #e3eef6 0%, #f1eef2 48%, #f8e9e3 100%)",
  frame: "rgba(255,255,255,0.28)",
  frameEdge: "rgba(255,255,255,0.7)",
  tint: "rgba(252,232,220,0.82)",
  // Teintes des concepts : pêche (mini-carte, rubans), vert (barre hachurée), bleu très clair (pastilles d'icône).
  peach: "rgba(252,232,220,0.82)",
  peachSoft: "#fde1d6",
  peachStrong: "#fbd2b4",
  peachInk: "#a8552a",
  green: "#b6d99b",
  greenSoft: "#e4f5d6",
  greenPale: "#f2faed",
  greenInk: "#4a7533",
  blueSoft: "#eaf4fe",
  blueInk: "#35668f",
  disc: "#353434",
  sky: "#f4f1f3",
  bg: "#f4f1f3",
  text: "#0c0c0d",
  muted: "#76777d",
  faint: "#96969a",
  // « glass » = carte blanche à bordure fine (nom gardé) ; « surface » = gris très clair.
  glass: "rgba(255,255,255,0.55)",
  glassStrong: "rgba(255,255,255,0.72)",
  glassEdge: "rgba(255,255,255,0.7)",
  surface: "rgba(255,255,255,0.62)",
  surface2: "#eef0f3",
  surface3: "#e3e6ea",
  border: "rgba(12,12,13,0.09)",
  borderStrong: "rgba(12,12,13,0.2)",
  // Instruments sombres (R1, R3, pastille R4), posés sur le clair.
  rail: "#000000",
  night: "#111417",
  night2: "#1b2024",
  night3: "#2a3035",
  nightText: "#f3f6f6",
  nightMuted: "#8a9599",
  nightFaint: "#4f585c",
  nightBorder: "rgba(255,255,255,0.09)",
  // Accent = le vert de la barre hachurée des concepts (avancement, ce qui vit).
  accent: "#a3d385",
  accentInk: "#4a7533",
  accentSoft: "#e4f5d6",
  accentGlow: "rgba(163,211,133,0.5)",
  ice: "#eaf4fe",
  // Neutres (anciens rehauts ivoire).
  ivory: "#f1f1ef",
  ivoryInk: "#62696c",
  // Villes : le nom suffit, pas de couleur.
  paris: "#62696c",
  parisSoft: "rgba(17,20,23,0.06)",
  lyon: "#62696c",
  lyonSoft: "rgba(17,20,23,0.06)",
  // Statuts : gris + turquoise pour ce qui vit + rouge pour l'alerte (R3).
  info: "#8a9194",
  warning: "#62696c",
  planned: "#62696c",
  progress: "#a3d385",
  success: "#111417",
  danger: "#dd2d37",
  infoSoft: "rgba(17,20,23,0.06)",
  warningSoft: "rgba(17,20,23,0.06)",
  plannedSoft: "rgba(17,20,23,0.06)",
  progressSoft: "#e4f5d6",
  successSoft: "rgba(17,20,23,0.06)",
  dangerSoft: "rgba(221,45,55,0.12)",
  // Argent (R5) : dégradé chaud rouge corail → orange → jaune pâle → blanc. Réservé aux flux d'argent.
  money1: "#ff4d3d",
  money2: "#ff8a3d",
  money3: "#ffd166",
  money4: "#fff4dc",
  // Réseau de neurones (étape 2)
  weightPos: "#a3d385",
  weightNeg: "#ff8a3d",
  neuronGlow: "#e4f5d6",
  // Ombres très légères ; la bordure fine fait le travail.
  shadow: "inset 0 0 0 1px rgba(255,255,255,0.7), 0 20px 48px -26px rgba(40,50,70,0.2)",
  shadowFrame: "inset 0 0 0 1px rgba(255,255,255,0.6), 0 40px 90px -50px rgba(60,80,110,0.3)",
  shadowLift: "0 1px 2px rgba(17,20,23,0.06), 0 14px 28px -20px rgba(17,20,23,0.32)",
  // Rayons, mesurés sur les références : verre R2 ≈ 20, instruments R1/R3 ≈ 32, carte média R4 ≈ 36.
  radiusCard: "32px",
  radiusInner: "14px",
  radiusInstrument: "32px",
  radiusMedia: "36px",
  // Polices : variables posées par next/font dans apps/web/app/layout.tsx.
  fontSans: "var(--font-geist), ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
  fontDisplay: "var(--font-bricolage), var(--font-geist), ui-sans-serif, system-ui, sans-serif",
  fontMono: "var(--font-geist-mono), ui-monospace, 'SF Mono', Menlo, monospace",
  fontDot: "var(--font-doto), var(--font-geist-mono), ui-monospace, monospace",
} as const;

export type Tokens = typeof tokens;

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase()).replace(/([a-z])(\d)/g, "$1$2");

/** Variables CSS `--k-*`. Déjà posées sur <html> par le layout racine ; à reposer seulement hors de l'app. */
export const themeVars: Record<string, string> = Object.fromEntries(
  Object.entries(tokens).map(([k, v]) => [`--k-${kebab(k)}`, v]),
);

/**
 * Thème Frost — blanc, tout simple (décision d'Amil, 19 déc. : plus de fond glacier, plus de verre teinté).
 * Surfaces blanches ou gris très clair, bordures fines, texte presque noir, UN accent (turquoise), rouge = alerte.
 * Les instruments sombres (rail, carte du trajet, pastille de relevé) portent le style.
 * Les composants n'utilisent que les variables CSS `--k-*` (posées sur <html> par apps/web/app/layout.tsx via `themeVars`).
 * Les NOMS sont stables depuis le brouillon ; seules les valeurs ont changé, et des noms ont été ajoutés.
 */
export const tokens = {
  // R8 (dashboard_cartes-blanches-rail-ronds) : cadre presque blanc posé sur un fond très pâle, cartes blanches sans bordure.
  // `bg` = fond de page (blanc cassé) ; `backdrop` = dégradé à peine visible derrière le cadre ; `frame` = le cadre ; `tint` = mini-carte teintée.
  backdrop: "linear-gradient(115deg, #e9f0f5 0%, #f2f3f4 52%, #f6f0ec 100%)",
  frame: "rgba(255,255,255,0.62)",
  tint: "#e7f5f6",
  sky: "#f4f6f8",
  bg: "#f4f6f8",
  text: "#111417",
  muted: "#62696c",
  faint: "#9aa1a4",
  // « glass » = carte blanche à bordure fine (nom gardé) ; « surface » = gris très clair.
  glass: "#ffffff",
  glassStrong: "#ffffff",
  glassEdge: "rgba(17,20,23,0.08)",
  surface: "#f2f4f6",
  surface2: "#e9ecef",
  surface3: "#dfe3e7",
  border: "rgba(17,20,23,0.09)",
  borderStrong: "rgba(17,20,23,0.18)",
  // Instruments sombres (R1, R3, pastille R4), posés sur le clair.
  rail: "#000000",
  night: "#111417",
  night2: "#1b2024",
  night3: "#2a3035",
  nightText: "#f3f6f6",
  nightMuted: "#8a9599",
  nightFaint: "#4f585c",
  nightBorder: "rgba(255,255,255,0.09)",
  // Seul accent vivant : la glace turquoise (crevasses #4cb7c2, glace #97dadc).
  accent: "#35bcc6",
  accentInk: "#0e7c87",
  accentSoft: "rgba(53,188,198,0.16)",
  accentGlow: "rgba(76,196,206,0.5)",
  ice: "#d7f1f3",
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
  progress: "#35bcc6",
  success: "#111417",
  danger: "#dd2d37",
  infoSoft: "rgba(17,20,23,0.06)",
  warningSoft: "rgba(17,20,23,0.06)",
  plannedSoft: "rgba(17,20,23,0.06)",
  progressSoft: "rgba(53,188,198,0.16)",
  successSoft: "rgba(17,20,23,0.06)",
  dangerSoft: "rgba(221,45,55,0.12)",
  // Argent (R5) : dégradé chaud rouge corail → orange → jaune pâle → blanc. Réservé aux flux d'argent.
  money1: "#ff4d3d",
  money2: "#ff8a3d",
  money3: "#ffd166",
  money4: "#fff4dc",
  // Réseau de neurones (étape 2)
  weightPos: "#35bcc6",
  weightNeg: "#ff8a3d",
  neuronGlow: "#97dadc",
  // Ombres très légères ; la bordure fine fait le travail.
  shadow: "0 1px 2px rgba(24,36,52,0.03), 0 18px 44px -22px rgba(24,36,52,0.14)",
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

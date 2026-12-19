/**
 * Thème Frost — clair. Couleurs échantillonnées dans design/assets/frost-glacier-sans-logo-4K.png
 * (node design/assets/build-backdrop.mjs affiche les relevés) et dans les références design/references/.
 * Les composants n'utilisent que les variables CSS `--k-*` (posées sur <html> par apps/web/app/layout.tsx via `themeVars`).
 * Les NOMS sont stables depuis le brouillon ; seules les valeurs ont changé, et des noms ont été ajoutés.
 */
export const tokens = {
  // Ciel du glacier (#accacf) = fond ; encre sombre sur panneaux clairs.
  sky: "#accacf",
  bg: "#accacf",
  text: "#111a1e",
  muted: "#54666b",
  faint: "#85989d",
  // Panneaux de verre CLAIRS posés sur l'image (R2 transposée) et cartes papier (moitié claire de R4).
  glass: "rgba(255,255,255,0.52)",
  glassStrong: "rgba(255,255,255,0.72)",
  glassEdge: "rgba(255,255,255,0.55)",
  surface: "#eef4f4",
  surface2: "#dfe9ea",
  surface3: "#d0dddf",
  border: "rgba(17,26,30,0.08)",
  borderStrong: "rgba(17,26,30,0.16)",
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
  ice: "#97dadc",
  // Rehauts : ivoire chaud des crêtes (#f2ecda).
  ivory: "#f2ecda",
  ivoryInk: "#8c7446",
  // Villes : deux tons tirés de l'image (ciel profond, crête chaude) — libellé d'abord, couleur ensuite.
  paris: "#4c6c75",
  parisSoft: "rgba(76,108,117,0.12)",
  lyon: "#8c7446",
  lyonSoft: "rgba(140,116,70,0.14)",
  // Statuts : gris + turquoise pour ce qui vit + rouge pour l'alerte (R3).
  info: "#7b8d92",
  warning: "#8c7446",
  planned: "#4c6c75",
  progress: "#35bcc6",
  success: "#111a1e",
  danger: "#dd2d37",
  infoSoft: "rgba(123,141,146,0.14)",
  warningSoft: "rgba(140,116,70,0.14)",
  plannedSoft: "rgba(76,108,117,0.12)",
  progressSoft: "rgba(53,188,198,0.16)",
  successSoft: "rgba(17,26,30,0.08)",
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
  // Ombres légères, comme sous la carte photo de R4 et la carte empilée de R6.
  shadow: "0 1px 1px rgba(17,26,30,0.03), 0 10px 28px -14px rgba(17,26,30,0.22)",
  shadowLift: "0 2px 4px rgba(17,26,30,0.06), 0 22px 44px -20px rgba(17,26,30,0.5)",
  // Rayons, mesurés sur les références : verre R2 ≈ 20, instruments R1/R3 ≈ 32, carte média R4 ≈ 36.
  radiusCard: "20px",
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

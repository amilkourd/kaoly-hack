/**
 * Thème BROUILLON (ui-designer). packages/shared/theme.ts n'existait pas à 14h07.
 * À remplacer par la DA du cofounder : seules les valeurs changent, pas les noms.
 * Les composants n'utilisent que les variables CSS `--k-*` (via `themeVars`) ou ces tokens (canvas).
 */
export const tokens = {
  // R1/R2/R3/R6 : noir profond, gris arrondis, filets blancs à 8 %
  bg: "#070708",
  surface: "#141416",
  surface2: "#1c1c1f",
  surface3: "#2a2a2e",
  border: "rgba(255,255,255,0.08)",
  borderStrong: "rgba(255,255,255,0.16)",
  glass: "rgba(40,40,44,0.55)",
  text: "#f2f2f3",
  muted: "#8d8d94",
  faint: "#55555c",
  // Accent unique lumineux (R1) : ce qui vit, l'IA, le trajet
  accent: "#2ee6c5",
  accentSoft: "rgba(46,230,197,0.12)",
  accentGlow: "rgba(46,230,197,0.45)",
  // Villes
  paris: "#a8b8d8",
  parisSoft: "rgba(168,184,216,0.12)",
  lyon: "#e8b54a",
  lyonSoft: "rgba(232,181,74,0.12)",
  // Statuts (point de couleur seul, R4)
  info: "#a8b8d8",
  warning: "#e8b54a",
  planned: "#b9a6ff",
  progress: "#2ee6c5",
  success: "#f2f2f3",
  danger: "#ff4d4d",
  infoSoft: "rgba(168,184,216,0.12)",
  warningSoft: "rgba(232,181,74,0.12)",
  plannedSoft: "rgba(185,166,255,0.12)",
  progressSoft: "rgba(46,230,197,0.12)",
  successSoft: "rgba(242,242,243,0.10)",
  dangerSoft: "rgba(255,77,77,0.14)",
  // Argent (R5) : dégradé chaud rouge → orange → jaune → blanc
  money1: "#ff4d3d",
  money2: "#ff8a3d",
  money3: "#ffd166",
  money4: "#fff4dc",
  // Réseau de neurones
  weightPos: "#2ee6c5",
  weightNeg: "#ff8a3d",
  neuronGlow: "#9ffbe9",
  radiusCard: "28px",
  radiusInner: "18px",
  fontSans: "'Geist', 'Inter', ui-sans-serif, system-ui, sans-serif",
  fontMono: "'Geist Mono', 'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, monospace",
} as const;

export type Tokens = typeof tokens;

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());

/** Variables CSS à poser sur le conteneur racine : style={themeVars}. */
export const themeVars: Record<string, string> = Object.fromEntries(
  Object.entries(tokens).map(([k, v]) => [`--k-${kebab(k)}`, v]),
);

import { FROST_LOGO_WIDTH, FROST_SYMBOL_PATH, FROST_SYMBOL_STROKE, FROST_WORD_PATH } from "./logo-paths";

export type FrostLogoProps = {
  /** "full" = symbole + mot « frost » ; "symbol" = symbole seul. */
  variant?: "full" | "symbol";
  /** Hauteur en px (le symbole occupe toute la hauteur). */
  size?: number;
  /** Couleur : hérite de `currentColor` par défaut (blanc sur le rail, encre sur panneau clair). */
  color?: string;
  className?: string;
};

/** Logo Frost redessiné d'après design/assets/frost-glacier.png. Fichiers : design/assets/logo/. */
export function FrostLogo({ variant = "full", size = 28, color = "currentColor", className }: FrostLogoProps) {
  const w = variant === "full" ? FROST_LOGO_WIDTH : 48;
  return (
    <svg role="img" aria-label="Frost" viewBox={`0 0 ${w} 48`} height={size} width={(size * w) / 48} fill="none" className={className}>
      <path d={FROST_SYMBOL_PATH} stroke={color} strokeWidth={FROST_SYMBOL_STROKE} strokeLinecap="round" strokeLinejoin="round" />
      {variant === "full" && <path d={FROST_WORD_PATH} fill={color} />}
    </svg>
  );
}

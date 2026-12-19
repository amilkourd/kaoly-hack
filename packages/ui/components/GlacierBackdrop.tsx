export type GlacierBackdropProps = {
  /** Gardé pour compatibilité ; sans effet. */
  basePath?: string;
  className?: string;
};

/**
 * Ancien fond de marque (glacier). Décision d'Amil du 19 déc. : plus d'image de fond, nulle part.
 * L'export reste pour ne casser aucun import ; le composant ne rend plus rien.
 */
export function GlacierBackdrop(_props: GlacierBackdropProps) {
  return null;
}

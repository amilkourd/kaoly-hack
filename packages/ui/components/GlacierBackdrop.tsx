import { cx } from "./cx";

const WIDTHS = [960, 1600, 2560, 3840];

export type GlacierBackdropProps = {
  /** Dossier public des versions web (générées par design/assets/build-backdrop.mjs). */
  basePath?: string;
  className?: string;
};

/**
 * Fond de marque : le glacier, ancré en bas à gauche pour que la crête reste visible à toute taille de fenêtre.
 * AVIF puis WebP, 4 largeurs ; le ciel libre accueille le contenu.
 */
export function GlacierBackdrop({ basePath = "/brand", className }: GlacierBackdropProps) {
  const set = (ext: string) => WIDTHS.map((w) => `${basePath}/glacier-${w}.${ext} ${w}w`).join(", ");
  return (
    <picture className={cx("pointer-events-none absolute inset-0 block bg-(--k-sky)", className)} aria-hidden>
      <source type="image/avif" srcSet={set("avif")} sizes="100vw" />
      <source type="image/webp" srcSet={set("webp")} sizes="100vw" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${basePath}/glacier-1600.webp`} alt="" decoding="async" className="size-full object-cover object-[left_bottom]" />
    </picture>
  );
}

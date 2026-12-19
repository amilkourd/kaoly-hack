import type { ReactNode } from "react";
import { IconVideoOff } from "../icons";
import { ContextChips, type ContextChip } from "./ContextChips";
import { cx } from "./cx";

export type ReadingBadgeProps = { value: string; label?: string; caption?: string; className?: string };

/** R4 : pastille NOIRE en surimpression — relevé en chiffres type afficheur + deux lignes minuscules. */
export function ReadingBadge({ value, label, caption, className }: ReadingBadgeProps) {
  return (
    <div className={cx("inline-flex h-[46px] items-center gap-3 rounded-[13px] bg-[#0d141b] pr-4 pl-3.5 text-white", className)}>
      <span className="font-dot text-[23px] leading-none font-medium tracking-[0.02em] whitespace-nowrap">{value}</span>
      {(label || caption) && (
        <span className="flex flex-col gap-[3px] text-[11px] leading-none">
          {label && <span className="font-medium">{label}</span>}
          {caption && <span className="text-white/55">{caption}</span>}
        </span>
      )}
    </div>
  );
}

export type MediaCardProps = {
  title: string;
  subtitle?: string;
  videoSrc?: string;
  poster?: string;
  chips: ContextChip[];
  footer?: ReactNode;
  /** Pastille noire en surimpression (R4), ex. { value: "−8 °C", label: "Temperature", caption: "Measured on site" }. */
  badge?: { value: string; label?: string; caption?: string };
  /** Pilule(s) de verre en bas à droite de l'image (R4 « 198 frosties »). */
  overlay?: ReactNode;
  /** Texte alternatif de l'image. */
  alt?: string;
  className?: string;
};

/**
 * R4 : grande carte photo (rayon 36) avec pastille noire en haut, pilule de verre en bas à droite,
 * posée sur une carte gris très clair : titre centré, sous-titre gris, barre pilule de stats.
 */
export function MediaCard({ title, subtitle, videoSrc, poster, chips, footer, badge, overlay, alt, className }: MediaCardProps) {
  return (
    <div className={cx("rounded-[40px] bg-(--k-surface) p-[5px] text-(--k-text) shadow-(--k-shadow)", className)}>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[35px] bg-(--k-surface3) shadow-[0_14px_26px_-16px_rgba(17,26,30,0.5)]">
        {videoSrc ? (
          <video src={videoSrc} poster={poster} controls playsInline className="size-full object-cover" />
        ) : poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={poster} alt={alt ?? title} className="size-full object-cover" />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 text-[14px] text-(--k-muted)">
            <IconVideoOff size={24} />
            No media attached
          </div>
        )}
        {badge && <ReadingBadge {...badge} className="absolute top-[14px] left-1/2 -translate-x-1/2" />}
        {overlay && <div className="absolute right-[22px] bottom-[20px] max-w-[80%]">{overlay}</div>}
      </div>
      <div className="flex flex-col items-center px-[21px] pt-[22px] pb-[19px] text-center">
        <div className="font-display text-[22px] leading-[1.15] font-medium tracking-[-0.01em]">{title}</div>
        {subtitle && <div className="mt-1.5 text-[16px] leading-tight text-(--k-muted)">{subtitle}</div>}
        {chips.length > 0 && <ContextChips chips={chips} className="mt-[18px] w-full" />}
        {footer && <div className="mt-4 w-full">{footer}</div>}
      </div>
    </div>
  );
}

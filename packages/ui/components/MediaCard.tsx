import type { ReactNode } from "react";
import { ContextChips, type ContextChip } from "./ContextChips";
import { cx } from "./cx";

export type MediaCardProps = {
  title: string;
  subtitle?: string;
  videoSrc?: string;
  poster?: string;
  chips: ContextChip[];
  footer?: ReactNode;
  /** Pastille verre en surimpression (R4), ex. { value: "−8 °C", label: "relevé" }. */
  badge?: { value: string; label?: string };
  className?: string;
};

export function MediaCard({ title, subtitle, videoSrc, poster, chips, footer, badge, className }: MediaCardProps) {
  return (
    <div className={cx("overflow-hidden rounded-(--k-radius-card) border border-(--k-border) bg-(--k-surface)", className)}>
      <div className="relative m-1.5 aspect-video overflow-hidden rounded-(--k-radius-inner) bg-(--k-surface3)">
        {badge && (
          <div className="absolute top-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-xl bg-(--k-bg)/75 px-3 py-1.5 backdrop-blur-md">
            <span className="font-mono text-lg text-(--k-text)">{badge.value}</span>
            {badge.label && <span className="text-[10px] leading-tight text-(--k-muted)">{badge.label}</span>}
          </div>
        )}
        {videoSrc ? (
          <video src={videoSrc} poster={poster} controls className="size-full object-cover" />
        ) : (
          <div
            className="flex size-full flex-col items-center justify-center gap-1 text-xs text-(--k-faint)"
            style={{ backgroundImage: "radial-gradient(circle at 1px 1px, var(--k-border-strong) 1px, transparent 1.6px)", backgroundSize: "5px 5px" }}
          >
            <span className="text-2xl" aria-hidden>🎥</span>
            Aucune vidéo jointe
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2 px-4 pt-2 pb-4">
        <div>
          <div className="text-base font-semibold text-(--k-text)">{title}</div>
          {subtitle && <div className="text-xs text-(--k-muted)">{subtitle}</div>}
        </div>
        <ContextChips chips={chips} />
        {footer}
      </div>
    </div>
  );
}

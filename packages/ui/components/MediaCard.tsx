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
  className?: string;
};

export function MediaCard({ title, subtitle, videoSrc, poster, chips, footer, className }: MediaCardProps) {
  return (
    <div className={cx("overflow-hidden rounded-(--k-radius-card) border border-(--k-border) bg-(--k-surface)", className)}>
      <div className="relative aspect-video bg-(--k-surface3)">
        {videoSrc ? (
          <video src={videoSrc} poster={poster} controls className="size-full object-cover" />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-1 text-xs text-(--k-faint)">
            <span className="text-2xl" aria-hidden>🎥</span>
            Aucune vidéo jointe
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2 p-3">
        <div>
          <div className="text-sm font-medium text-(--k-text)">{title}</div>
          {subtitle && <div className="text-xs text-(--k-muted)">{subtitle}</div>}
        </div>
        <ContextChips chips={chips} />
        {footer}
      </div>
    </div>
  );
}

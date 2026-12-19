import { IconVideo } from "../icons";
import { cx } from "./cx";

export type UploadRowProps = {
  fileName: string;
  sizeLabel?: string;
  /** 0..1, fourni par le vrai envoi (ex. progression Supabase Storage). */
  progress: number;
  className?: string;
};

/** Ligne de fichier + barre de progression fine (R7). */
export function UploadRow({ fileName, sizeLabel, progress, className }: UploadRowProps) {
  const pct = Math.round(Math.max(0, Math.min(1, progress)) * 100);
  return (
    <div className={cx("flex items-center gap-3 rounded-(--k-radius-inner) border border-(--k-border) bg-(--k-surface2) px-3 py-2.5", className)}>
      <span className="flex size-9 items-center justify-center rounded-lg bg-(--k-surface3) text-(--k-text)"><IconVideo size={18} /></span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm text-(--k-text)">{fileName}</div>
        {sizeLabel && <div className="text-[11px] text-(--k-faint)">{sizeLabel}</div>}
      </div>
      <div className="h-1 w-24 overflow-hidden rounded-full bg-(--k-surface3)">
        <div className={cx("h-full rounded-full", pct === 100 ? "bg-(--k-accent)" : "bg-(--k-text)")} style={{ width: `${pct}%` }} />
      </div>
      <span className="w-9 text-right font-mono text-[11px] text-(--k-muted) tabular-nums">{pct} %</span>
    </div>
  );
}

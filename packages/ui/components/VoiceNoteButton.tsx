"use client";
import { cx } from "./cx";

export type VoiceNoteButtonProps = {
  recording: boolean;
  onPressStart: () => void;
  onPressEnd: () => void;
  /** Secondes enregistrées, fournies par l'appelant. */
  elapsedSec?: number;
  label?: string;
  isDisabled?: boolean;
  className?: string;
};

/** Geste « maintenir pour dicter » (WhatsApp). */
export function VoiceNoteButton({ recording, onPressStart, onPressEnd, elapsedSec, label = "Maintenir pour dicter la vraie panne", isDisabled, className }: VoiceNoteButtonProps) {
  return (
    <button
      type="button"
      disabled={isDisabled}
      onPointerDown={(e) => {
        (e.currentTarget as HTMLButtonElement).setPointerCapture(e.pointerId);
        onPressStart();
      }}
      onPointerUp={onPressEnd}
      onPointerCancel={onPressEnd}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) onPressStart();
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") onPressEnd();
      }}
      className={cx(
        "flex w-full touch-none items-center gap-3 rounded-full px-3 py-2.5 text-left transition select-none disabled:opacity-40",
        recording ? "bg-(--k-accent) text-(--k-bg) shadow-[0_0_24px_var(--k-accent-glow)]" : "bg-(--k-glass) text-(--k-text) backdrop-blur-md border border-(--k-border)",
        className,
      )}
    >
      <span className={cx("flex size-10 shrink-0 items-center justify-center rounded-full text-lg", recording ? "bg-(--k-bg)/20" : "bg-(--k-accent-soft)")} aria-hidden>
        <svg viewBox="0 0 20 16" className="h-4 w-5" aria-hidden>
          {[3, 9, 14, 6, 11, 4].map((hh, i) => (
            <rect key={i} x={1 + i * 3.2} y={8 - hh / 2} width={1.6} height={hh} rx={0.8} fill="currentColor" className={recording ? "animate-pulse" : ""} />
          ))}
        </svg>
      </span>
      <span className="flex-1 text-sm font-medium">{recording ? "Je vous écoute… relâchez pour envoyer" : label}</span>
      {recording && elapsedSec !== undefined && <span className="font-mono text-sm tabular-nums">{elapsedSec.toFixed(0)} s</span>}
    </button>
  );
}

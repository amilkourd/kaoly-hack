"use client";
import { cx } from "./cx";

export type CameraCaptureButtonProps = {
  recording: boolean;
  onToggle: () => void;
  /** Secondes écoulées, fournies par l'appelant (vrai chrono d'enregistrement). */
  elapsedSec?: number;
  isDisabled?: boolean;
  className?: string;
};

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function CameraCaptureButton({ recording, onToggle, elapsedSec, isDisabled, className }: CameraCaptureButtonProps) {
  return (
    <div className={cx("flex flex-col items-center gap-2", className)}>
      {recording && elapsedSec !== undefined && (
        <span className="rounded-md bg-(--k-danger) px-2 py-0.5 font-mono text-xs font-semibold text-(--k-text) tabular-nums">{mmss(elapsedSec)}</span>
      )}
      <button
        type="button"
        onClick={onToggle}
        disabled={isDisabled}
        aria-label={recording ? "Arrêter l'enregistrement" : "Filmer l'équipement"}
        className="flex size-20 items-center justify-center rounded-full border-4 border-(--k-text) transition active:scale-95 disabled:opacity-40"
      >
        <span
          className={cx(
            "bg-(--k-danger) transition-all duration-200",
            recording ? "size-8 rounded-md" : "size-16 rounded-full",
          )}
        />
      </button>
    </div>
  );
}

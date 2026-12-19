"use client";
import { Button } from "@heroui/react";
import { useEffect } from "react";
import { cx } from "./cx";

export type ValidationBarProps = {
  onValidate?: () => void;
  /** Modifier en dictant (onde vocale, R6). */
  onEdit?: () => void;
  onReject?: () => void;
  /** Avis du modèle de validation (mode ombre). null = pas encore d'avis. */
  model?: { decision: "valider" | "refuser"; confidence: number } | null;
  /** Active les raccourcis R / M / V. */
  shortcuts?: boolean;
  isDisabled?: boolean;
  className?: string;
};

function Wave() {
  return (
    <svg viewBox="0 0 20 16" className="h-4 w-5" aria-hidden>
      {[3, 9, 14, 6, 11, 4].map((h, i) => (
        <rect key={i} x={1 + i * 3.2} y={8 - h / 2} width={1.6} height={h} rx={0.8} fill="currentColor" />
      ))}
    </svg>
  );
}

/** Barre pilule ✕ / onde / ✓ (R6) + avis du modèle en mode ombre. */
export function ValidationBar({ onValidate, onEdit, onReject, model, shortcuts, isDisabled, className }: ValidationBarProps) {
  useEffect(() => {
    if (!shortcuts || isDisabled) return;
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "v" && onValidate) onValidate();
      if (k === "m" && onEdit) onEdit();
      if (k === "r" && onReject) onReject();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [shortcuts, isDisabled, onValidate, onEdit, onReject]);

  const pill = "h-11 rounded-full border border-(--k-border) bg-(--k-glass) text-(--k-text) backdrop-blur-md hover:bg-(--k-surface3)";
  return (
    <div className={cx("flex flex-col gap-2", className)}>
      <div className="flex items-center gap-2">
        {onReject && (
          <Button aria-label="Refuser (R)" className={cx(pill, "flex-1")} isDisabled={isDisabled} onPress={onReject}>
            <span className="text-lg">✕</span>
          </Button>
        )}
        {onEdit && (
          <Button aria-label="Modifier en dictant (M)" className={cx(pill, "w-16 shrink-0")} isDisabled={isDisabled} onPress={onEdit}>
            <Wave />
          </Button>
        )}
        {onValidate && (
          <Button aria-label="Valider (V)" className={cx(pill, "flex-[1.4] bg-(--k-text) text-(--k-bg) hover:bg-(--k-text)/90")} isDisabled={isDisabled} onPress={onValidate}>
            <span className="text-lg font-semibold text-(--k-bg)">✓</span>
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-2 text-[11px] text-(--k-muted)">
        {shortcuts ? <span className="font-mono text-(--k-faint)">R refuser · M dicter · V valider</span> : <span />}
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="size-1.5 rounded-full bg-(--k-accent) shadow-[0_0_8px_var(--k-accent-glow)]" />
          mode ombre :{" "}
          {model ? (
            <>
              le modèle aurait <b className="text-(--k-text)">{model.decision === "valider" ? "validé" : "refusé"}</b>{" "}
              <span className="font-mono">{Math.round(model.confidence * 100)} %</span>
            </>
          ) : (
            "pas encore d'avis"
          )}
        </span>
      </div>
    </div>
  );
}

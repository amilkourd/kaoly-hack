"use client";
import { Button } from "@heroui/react";
import { useEffect } from "react";
import { IconCheck, IconClose, IconWave } from "../icons";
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
  /** light = sur panneau clair (défaut) · glass = sur image ou carte sombre, littéral R6. */
  tone?: "light" | "glass";
  className?: string;
};

/**
 * R6 : trois boutons pilule de verre de même ton — ✕ large, onde étroite, ✓ large — et UNE ligne grise centrée dessous
 * (l'avis du modèle, seulement quand il existe). Raccourcis et explication du mode ombre : en info-bulle.
 */
export function ValidationBar({ onValidate, onEdit, onReject, model, shortcuts, isDisabled, tone = "light", className }: ValidationBarProps) {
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

  const glass = tone === "glass";
  const pill = cx(
    "h-[50px] min-w-0 rounded-full border-0 p-0 shadow-none outline-none transition-colors focus-visible:ring-2 disabled:opacity-40",
    glass ? "bg-white/[0.16] text-white backdrop-blur-xl hover:bg-white/[0.26] focus-visible:ring-white/70" : "border border-(--k-border) bg-(--k-glass) text-(--k-text) hover:bg-(--k-surface) focus-visible:ring-(--k-text)/50",
  );
  return (
    <div className={cx("flex flex-col gap-3", className)}>
      <div className="flex items-center gap-[10px]">
        {onReject && (
          <Button aria-label={shortcuts ? "Reject (R)" : "Reject"} className={cx(pill, "flex-1")} isDisabled={isDisabled} onPress={onReject}>
            <IconClose size={24} />
          </Button>
        )}
        {onEdit && (
          <Button aria-label={shortcuts ? "Edit by voice (M)" : "Edit by voice"} className={cx(pill, "w-[62px] shrink-0")} isDisabled={isDisabled} onPress={onEdit}>
            <IconWave size={24} />
          </Button>
        )}
        {onValidate && (
          <Button aria-label={shortcuts ? "Approve (V)" : "Approve"} className={cx(pill, "flex-1")} isDisabled={isDisabled} onPress={onValidate}>
            <IconCheck size={24} />
          </Button>
        )}
      </div>
      {model && (
        <p className={cx("text-center text-[14px] leading-snug", glass ? "text-white/55" : "text-(--k-muted)")} title="Shadow mode: the validation model gives its opinion, the office decides. Keys: R reject · M dictate · V approve.">
          The model would {model.decision === "valider" ? "approve" : "reject"} · <span className="tabular-nums">{Math.round(model.confidence * 100)} %</span>
        </p>
      )}
    </div>
  );
}

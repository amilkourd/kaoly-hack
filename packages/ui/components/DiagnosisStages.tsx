import type { ReactNode } from "react";
import { IconChat, IconCheck, IconKelvin } from "../icons";
import { cx } from "./cx";

export type DiagnosisStagesProps = {
  /** Ce que le client a signalé (texte du cas, non traduit). */
  report?: string | null;
  /** Suggestion du modèle de diagnostic : libellé HUMAIN ; `code` et `note` restent en info-bulle. */
  possibleCause?: { label: string; /** 0..1 */ confidence?: number | null; code?: string; note?: string } | null;
  /** Constat du technicien sur site. */
  confirmed?: { label: string; code?: string; note?: string } | null;
  className?: string;
};

function Row({ icon, title, children, quiet }: { icon: ReactNode; title?: string; children: ReactNode; quiet?: boolean }) {
  return (
    <div className="flex items-start gap-3.5" title={title}>
      <span className={cx("mt-px flex size-[30px] shrink-0 items-center justify-center rounded-full", quiet ? "bg-(--k-text)/[0.05] text-(--k-faint)" : "bg-(--k-text)/[0.08] text-(--k-text)")}>{icon}</span>
      <div className={cx("min-w-0 flex-1 pt-[4px] text-[16px] leading-snug", quiet ? "text-(--k-faint)" : "text-(--k-text)")}>{children}</div>
    </div>
  );
}

/**
 * Les trois étapes à ne jamais confondre : signalement du client / « Possible cause · … » (suggestion du modèle) /
 * « Confirmed on site · … » (constat du technicien). Une icône et une phrase par étape ; codes et méthode en info-bulle.
 */
export function DiagnosisStages({ report, possibleCause, confirmed, className }: DiagnosisStagesProps) {
  const pct = typeof possibleCause?.confidence === "number" ? Math.round(possibleCause.confidence * 100) : null;
  const tip = (x?: { code?: string; note?: string } | null) => [x?.code, x?.note].filter(Boolean).join(" · ") || undefined;
  return (
    <div className={cx("flex flex-col gap-4", className)}>
      <Row icon={<IconChat size={17} />} title="Customer report" quiet={!report}>
        {report ? <>“{report}”</> : "No customer report"}
      </Row>
      <Row icon={<IconKelvin size={17} />} title={tip(possibleCause) ?? "Suggested by the diagnostic model"} quiet={!possibleCause}>
        {possibleCause ? (
          <>
            <span className="text-(--k-muted)">Possible cause · </span>
            {possibleCause.label}
            {pct !== null && <span className="text-(--k-muted) tabular-nums"> · {pct} %</span>}
          </>
        ) : (
          "No possible cause yet"
        )}
      </Row>
      <Row icon={<IconCheck size={17} />} title={tip(confirmed) ?? "Technician's report"} quiet={!confirmed}>
        {confirmed ? (
          <>
            <span className="text-(--k-muted)">Confirmed on site · </span>
            <span className="font-medium">{confirmed.label}</span>
          </>
        ) : (
          "Not confirmed on site yet"
        )}
      </Row>
    </div>
  );
}

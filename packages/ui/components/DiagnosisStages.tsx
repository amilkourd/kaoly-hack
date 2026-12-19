import { cx } from "./cx";

export type DiagnosisStagesProps = {
  /** Ce que le client a signalé (texte du cas, non traduit). */
  report?: string | null;
  /** Suggestion du modèle de diagnostic. */
  possibleCause?: { label: string; /** 0..1 */ confidence?: number | null; note?: string } | null;
  /** Constat du technicien sur site. */
  confirmed?: { label: string; note?: string } | null;
  className?: string;
};

function Row({ caption, children, quiet }: { caption: string; children: React.ReactNode; quiet?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <dt className="text-[10px] leading-none font-medium tracking-[0.14em] text-(--k-muted) uppercase">{caption}</dt>
      <dd className={cx("text-[15px] leading-snug", quiet ? "text-(--k-faint)" : "text-(--k-text)")}>{children}</dd>
    </div>
  );
}

/**
 * Les trois étapes à ne jamais confondre : signalement du client / « Possible cause · … » (suggestion du modèle) /
 * « Confirmed on site · … » (constat du technicien). Le signalement reprend l'extrait à barre verticale de R6.
 */
export function DiagnosisStages({ report, possibleCause, confirmed, className }: DiagnosisStagesProps) {
  const pct = typeof possibleCause?.confidence === "number" ? Math.round(possibleCause.confidence * 100) : null;
  return (
    <dl className={cx("flex flex-col gap-4", className)}>
      <Row caption="Customer report" quiet={!report}>
        {report ? <span className="block border-l-[1.5px] border-(--k-text)/30 pl-3">{report}</span> : "No customer report on file."}
      </Row>
      <Row caption="Model suggestion" quiet={!possibleCause}>
        {possibleCause ? (
          <>
            <span className="text-(--k-muted)">Possible cause · </span>
            {possibleCause.label}
            {pct !== null && <span className="text-(--k-muted) tabular-nums"> · {pct} %</span>}
            {possibleCause.note && <span className="mt-1 block text-[13px] text-(--k-muted)">{possibleCause.note}</span>}
          </>
        ) : (
          "No suggestion yet."
        )}
      </Row>
      <Row caption="Technician's report" quiet={!confirmed}>
        {confirmed ? (
          <>
            <span className="text-(--k-muted)">Confirmed on site · </span>
            <span className="font-medium">{confirmed.label}</span>
            {confirmed.note && <span className="mt-1 block text-[13px] text-(--k-muted)">{confirmed.note}</span>}
          </>
        ) : (
          "No technician report yet."
        )}
      </Row>
    </dl>
  );
}

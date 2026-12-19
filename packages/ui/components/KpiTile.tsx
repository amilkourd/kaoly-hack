import { cx } from "./cx";

export type KpiTileProps = {
  label: string;
  /** La valeur, sans unité : "26", "1 240", "82". */
  value: string;
  /** Unité en petit à côté : "h", "€", "%". */
  unit?: string;
  /** Variation affichée telle quelle, ex. "+12 %" ; le signe colore. */
  delta?: string;
  /** true si une hausse est une bonne nouvelle (défaut). */
  higherIsBetter?: boolean;
  period?: string;
  /** Texte d'alerte : affiche la pastille ronde rouge (R3). */
  alert?: string;
  size?: "md" | "lg";
  className?: string;
};

/** Libellé gris + très gros chiffre + petite unité (R3, R6). */
export function KpiTile({ label, value, unit, delta, higherIsBetter = true, period, alert, size = "md", className }: KpiTileProps) {
  const d = delta?.trim() ?? "";
  const up = d.startsWith("+");
  const down = d.startsWith("-") || d.startsWith("−");
  const good = (up && higherIsBetter) || (down && !higherIsBetter);
  const bad = (down && higherIsBetter) || (up && !higherIsBetter);
  return (
    <div className={cx("relative flex flex-col gap-1 rounded-(--k-radius-card) border border-(--k-border) bg-(--k-surface) p-5", className)}>
      <div className="pr-10 text-[13px] text-(--k-muted)">{label}</div>
      <div className="flex items-baseline gap-1.5">
        <span className={cx("font-semibold tracking-tight text-(--k-text) tabular-nums", size === "lg" ? "text-6xl" : "text-[44px] leading-none")}>{value}</span>
        {unit && <span className="text-base text-(--k-text)/80">{unit}</span>}
      </div>
      {(delta || period) && (
        <div className="mt-1 flex items-center gap-2 text-xs">
          {delta && <span className={cx("font-mono tabular-nums", good && "text-(--k-accent)", bad && "text-(--k-danger)", !good && !bad && "text-(--k-muted)")}>{delta}</span>}
          {period && <span className="text-(--k-faint)">{period}</span>}
        </div>
      )}
      {alert && (
        <div className="absolute top-4 right-4 flex size-10 items-center justify-center rounded-full border-2 border-(--k-danger) text-[11px] font-bold text-(--k-text)" title={alert} aria-label={`Alerte : ${alert}`}>
          !
        </div>
      )}
      {alert && <div className="text-xs text-(--k-danger)">{alert}</div>}
    </div>
  );
}

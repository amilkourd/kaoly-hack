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
  /** Texte d'alerte : affiche la pastille ronde à anneau rouge (R3). */
  alert?: string;
  size?: "md" | "lg";
  /** glass = verre clair (défaut) · night = carte sombre littérale de R3 · plain = sans surface (dans un autre panneau). */
  tone?: "glass" | "night" | "plain";
  className?: string;
};

/**
 * R3 : libellé gris 17 px, très gros chiffre (46 px, graisse 500, serré) + petite unité 17 px, pastille à anneau rouge.
 * Thème clair : même structure sur verre clair ; `tone="night"` rend la carte sombre de la référence.
 */
export function KpiTile({ label, value, unit, delta, higherIsBetter = true, period, alert, size = "md", tone = "glass", className }: KpiTileProps) {
  const d = delta?.trim() ?? "";
  const up = d.startsWith("+");
  const down = d.startsWith("-") || d.startsWith("−");
  const bad = (down && higherIsBetter) || (up && !higherIsBetter);
  const night = tone === "night";
  const muted = night ? "text-(--k-night-muted)" : "text-(--k-muted)";
  return (
    <div
      className={cx(
        "relative flex min-w-0 flex-col",
        tone === "glass" && "rounded-[20px] bg-(--k-glass) p-[22px] text-(--k-text) backdrop-blur-2xl backdrop-saturate-125",
        night && "rounded-[32px] bg-(--k-night) px-[30px] py-[28px] text-(--k-night-text)",
        tone === "plain" && "text-(--k-text)",
        className,
      )}
    >
      <div className={cx("text-[17px] leading-tight", muted, alert && "pr-14")}>{label}</div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className={cx("leading-[0.9] font-medium tracking-[-0.03em] tabular-nums", size === "lg" ? "text-[56px]" : "text-[46px]")}>{value}</span>
        {unit && <span className="text-[17px] font-medium">{unit}</span>}
      </div>
      {(delta || period || alert) && (
        <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[13px] leading-snug">
          {delta && <span className={cx("font-medium tabular-nums", bad ? "text-(--k-danger)" : night ? "text-(--k-night-text)" : "text-(--k-text)")}>{delta}</span>}
          {period && <span className={muted}>{period}</span>}
          {alert && <span className="text-(--k-danger)">{alert}</span>}
        </div>
      )}
      {alert && (
        <span
          role="img"
          aria-label={`Alert: ${alert}`}
          className="absolute top-[18px] right-[18px] flex size-[44px] items-center justify-center rounded-full border-[3px] border-(--k-danger) bg-black text-[11px] leading-none font-bold text-white tabular-nums"
        >
          {delta ? delta.replace(/\s/g, "") : ""}
        </span>
      )}
    </div>
  );
}

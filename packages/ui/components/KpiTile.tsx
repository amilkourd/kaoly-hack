import { cx } from "./cx";

export type KpiTileProps = {
  /** Un mot ou deux, en clair (jamais un code). */
  label: string;
  /** La valeur, sans unité : "26", "1 240", "82". */
  value: string;
  /** Unité en petit à côté : "h", "€", "%". */
  unit?: string;
  /** Variation affichée telle quelle, ex. "+12 %" ; le signe colore. */
  delta?: string;
  /** true si une hausse est une bonne nouvelle (défaut). */
  higherIsBetter?: boolean;
  /** Précision de période ou de périmètre : en info-bulle, pas sur la surface. */
  period?: string;
  /** Texte d'alerte : affiche la pastille ronde à anneau rouge (R3) ; le texte est en info-bulle. */
  alert?: string;
  /** Explication (méthode, source, réserve) : en info-bulle. */
  hint?: string;
  size?: "md" | "lg";
  /** glass = verre clair (défaut) · night = carte sombre littérale de R3 · plain = sans surface (dans un autre panneau). */
  tone?: "glass" | "night" | "plain";
  className?: string;
};

/**
 * R3 : libellé gris 17 px, très gros chiffre (46 px, graisse 500, serré) + petite unité 17 px, pastille à anneau rouge.
 * Un chiffre, un mot : période, méthode et alerte détaillée vont en info-bulle (attribut title).
 */
export function KpiTile({ label, value, unit, delta, higherIsBetter = true, period, alert, hint, size = "md", tone = "glass", className }: KpiTileProps) {
  const d = delta?.trim() ?? "";
  const up = d.startsWith("+");
  const down = d.startsWith("-") || d.startsWith("−");
  const bad = (down && higherIsBetter) || (up && !higherIsBetter);
  const night = tone === "night";
  const tip = [period, hint, alert].filter(Boolean).join(" · ") || undefined;
  return (
    <div
      title={tip}
      className={cx(
        "relative flex min-w-0 flex-col",
        tone === "glass" && "rounded-[20px] bg-(--k-glass) p-6 text-(--k-text) shadow-(--k-shadow) backdrop-blur-2xl backdrop-saturate-125",
        night && "rounded-[32px] bg-(--k-night) px-[30px] py-[28px] text-(--k-night-text) shadow-(--k-shadow-lift)",
        tone === "plain" && "text-(--k-text)",
        className,
      )}
    >
      <div className={cx("text-[17px] leading-tight", night ? "text-(--k-night-muted)" : "text-(--k-muted)", alert && "pr-14")}>{label}</div>
      <div className="mt-3.5 flex items-baseline gap-2">
        <span className={cx("leading-[0.9] font-medium tracking-[-0.03em] tabular-nums", size === "lg" ? "text-[56px]" : "text-[46px]")}>{value}</span>
        {unit && <span className="text-[17px] font-medium">{unit}</span>}
        {delta && !alert && <span className={cx("ml-1 text-[15px] font-medium tabular-nums", bad ? "text-(--k-danger)" : night ? "text-(--k-night-muted)" : "text-(--k-muted)")}>{delta}</span>}
      </div>
      {alert && (
        <span
          role="img"
          aria-label={`Alert: ${alert}`}
          className="absolute top-[18px] right-[18px] flex size-[44px] items-center justify-center rounded-full border-[3px] border-(--k-danger) bg-black text-[12px] leading-none font-bold text-white tabular-nums"
        >
          {delta ? delta.replace(/\s/g, "") : ""}
        </span>
      )}
    </div>
  );
}

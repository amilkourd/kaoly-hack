import { cx } from "./cx";

export type ContextChip = {
  kind: "intervention" | "machine" | "historique" | "appel" | "heure" | "lieu" | "meteo" | "autre";
  label: string;
  value: string;
};

const ICON: Record<ContextChip["kind"], string> = {
  intervention: "🧾",
  machine: "❄️",
  historique: "🕘",
  appel: "📞",
  heure: "⏱",
  lieu: "📍",
  meteo: "🌡",
  autre: "•",
};

export type ContextChipsProps = { chips: ContextChip[]; className?: string; overlay?: boolean };

export function ContextChips({ chips, className, overlay }: ContextChipsProps) {
  return (
    <div className={cx("flex flex-wrap gap-1.5", className)}>
      {chips.map((c, i) => (
        <span
          key={i}
          className={cx(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs",
            overlay ? "bg-(--k-glass) text-(--k-text) backdrop-blur-md" : "bg-(--k-surface3) text-(--k-text)",
          )}
          title={c.label}
        >
          <span aria-hidden>{ICON[c.kind]}</span>
          <span className="text-(--k-muted)">{c.label}</span>
          <span className="font-medium">{c.value}</span>
        </span>
      ))}
    </div>
  );
}

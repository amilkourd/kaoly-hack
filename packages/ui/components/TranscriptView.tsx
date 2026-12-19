import { cx } from "./cx";

export type TranscriptItem =
  | { kind: "message"; channel: "appel" | "whatsapp"; from: "client" | "agent"; text: string; at?: string }
  | { kind: "action"; label: string; detail?: string; at?: string };

export type TranscriptViewProps = { items: TranscriptItem[]; className?: string };

/** Conversation + actions de Kelvin intercalées. Sobre : bulles sur verre clair, actions en ligne fine. (Refonte d'après R6/R7 : étape 2.) */
export function TranscriptView({ items, className }: TranscriptViewProps) {
  return (
    <div className={cx("flex flex-col gap-3 rounded-[20px] border border-(--k-border) bg-(--k-glass) p-5 text-(--k-text) shadow-(--k-shadow)", className)}>
      {items.map((it, i) => {
        if (it.kind === "action") {
          return (
            <div key={i} title={it.at} className="flex items-baseline gap-2.5 py-0.5 text-[14px] leading-snug">
              <span className="size-[7px] shrink-0 translate-y-[-1px] rounded-full bg-(--k-accent)" aria-hidden />
              <span className="font-medium text-(--k-text)">{it.label}</span>
              {it.detail && <span className="min-w-0 text-(--k-muted)">{it.detail}</span>}
              </div>
          );
        }
        const client = it.from === "client";
        return (
          <div key={i} className={cx("flex flex-col", client ? "items-start" : "items-end")}>
            <div
              title={`${client ? "Customer" : "Kelvin"} · ${it.channel === "appel" ? "Call" : "WhatsApp"}${it.at ? ` · ${it.at}` : ""}`}
              className={cx("max-w-[82%] rounded-[20px] px-4 py-2.5 text-[15px] leading-snug", client ? "bg-white/75 text-(--k-text)" : "bg-(--k-night) text-white")}
            >
              {it.text}
            </div>
          </div>
        );
      })}
    </div>
  );
}

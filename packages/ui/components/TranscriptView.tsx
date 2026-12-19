import { cx } from "./cx";

export type TranscriptItem =
  | { kind: "message"; channel: "appel" | "whatsapp"; from: "client" | "agent"; text: string; at?: string }
  | { kind: "action"; label: string; detail?: string; at?: string };

export type TranscriptViewProps = { items: TranscriptItem[]; className?: string };

export function TranscriptView({ items, className }: TranscriptViewProps) {
  return (
    <div className={cx("flex flex-col gap-2", className)}>
      {items.map((it, i) => {
        if (it.kind === "action") {
          return (
            <div key={i} className="mx-auto flex max-w-[90%] items-center gap-2 rounded-lg border border-dashed border-(--k-accent)/40 bg-(--k-accent-soft) px-2.5 py-1.5 text-[11px] text-(--k-accent)">
              <span aria-hidden>⚡</span>
              <span className="font-medium">{it.label}</span>
              {it.detail && <span className="text-(--k-text)/70">{it.detail}</span>}
              {it.at && <span className="ml-auto font-mono text-(--k-faint)">{it.at}</span>}
            </div>
          );
        }
        const client = it.from === "client";
        return (
          <div key={i} className={cx("flex flex-col gap-0.5", client ? "items-start" : "items-end")}>
            <div
              className={cx(
                "max-w-[80%] rounded-2xl px-3 py-2 text-sm",
                client ? "rounded-bl-sm bg-(--k-surface3) text-(--k-text)" : "rounded-br-sm bg-(--k-paris-soft) text-(--k-text)",
              )}
            >
              {it.text}
            </div>
            <div className="flex gap-1.5 px-1 text-[10px] text-(--k-faint)">
              <span>{it.channel === "appel" ? "📞 Appel" : "💬 WhatsApp"}</span>
              <span>· {client ? "Client" : "Agent"}</span>
              {it.at && <span className="font-mono">· {it.at}</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

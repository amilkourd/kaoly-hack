import type { ReactNode } from "react";

/** Zone nommée d'un croquis fil de fer. */
export function Zone({ name, note, children, className = "" }: { name: string; note?: string; children?: ReactNode; className?: string }) {
  return (
    <div className={`relative rounded-(--k-radius-card) border border-dashed border-(--k-border-strong) p-3 pt-7 ${className}`}>
      <div className="absolute top-2 left-3 flex gap-2 font-mono text-[10px] tracking-wide text-(--k-faint) uppercase">
        <span className="text-(--k-accent)">{name}</span>
        {note && <span className="normal-case">{note}</span>}
      </div>
      {children}
    </div>
  );
}

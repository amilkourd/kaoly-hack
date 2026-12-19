import type { ReactNode } from "react";

/** Un composant À CÔTÉ de son recadrage de référence : « Reference » | « Frost ». Le détail de ce qui est repris est dans design/DESIGN_NOTES.md. */
export function RefPair({ name, zone, taken, src, refWidth = 360, refBg = "#0b0e13", children, frostBg = "sky" }: { name: string; zone: string; taken?: string; src: string; refWidth?: number; refBg?: string; children: ReactNode; frostBg?: "sky" | "paper" | "night" }) {
  return (
    <section className="flex flex-col gap-4" title={taken}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="font-display text-[24px] font-medium tracking-[-0.01em]">{name}</h2>
        <span className="text-[16px] text-(--k-muted)">{zone}</span>
      </div>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,auto)_minmax(0,1fr)]">
        <figure className="flex flex-col gap-2.5">
          <figcaption className="text-[15px] text-(--k-muted)">Reference</figcaption>
          <div className="flex items-center justify-center overflow-hidden rounded-[20px] p-4" style={{ background: refBg }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={`Reference crop: ${zone}`} style={{ width: refWidth, maxWidth: "100%" }} className="block h-auto" />
          </div>
        </figure>
        <div className="flex min-w-0 flex-col gap-2.5">
          <div className="text-[15px] text-(--k-muted)">Frost</div>
          <div className={frostBg === "night" ? "rounded-[20px] bg-[#0b0e13] p-5" : frostBg === "paper" ? "rounded-[20px] bg-(--k-surface) p-5" : ""}>{children}</div>
        </div>
      </div>
    </section>
  );
}

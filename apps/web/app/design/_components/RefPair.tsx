import type { ReactNode } from "react";
import { Caption } from "@kaoly/ui";

/** Un composant À CÔTÉ de son recadrage de référence : « Reference » | « Frost ». */
export function RefPair({ name, zone, taken, src, refWidth = 360, refBg = "#0b0e13", children, frostBg = "sky" }: { name: string; zone: string; taken: string; src: string; refWidth?: number; refBg?: string; children: ReactNode; frostBg?: "sky" | "paper" | "night" }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2>{name}</h2>
        <span className="text-[13px] text-(--k-muted)">{zone}</span>
      </div>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,auto)_minmax(0,1fr)]">
        <figure className="flex flex-col gap-2">
          <Caption className="text-(--k-muted)">Reference</Caption>
          <div className="flex items-center justify-center overflow-hidden rounded-[20px] p-4" style={{ background: refBg }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={`Reference crop: ${zone}`} style={{ width: refWidth, maxWidth: "100%" }} className="block h-auto" />
          </div>
        </figure>
        <div className="flex min-w-0 flex-col gap-2">
          <Caption className="text-(--k-muted)">Frost</Caption>
          <div className={frostBg === "night" ? "rounded-[20px] bg-[#0b0e13] p-4" : frostBg === "paper" ? "rounded-[20px] bg-(--k-surface) p-4" : "rounded-[20px] p-0"}>{children}</div>
        </div>
      </div>
      <p className="max-w-3xl text-[13px] leading-snug text-(--k-muted)">{taken}</p>
    </section>
  );
}

import type { ReactNode } from "react";
import { cx } from "./cx";

export type TimelineStep = {
  label: string;
  detail?: string;
  state: "done" | "current" | "todo";
  at?: string;
};

export type InterventionTimelineProps = {
  steps: TimelineStep[];
  /** Chiffre en bas à droite (R1 : « 20 / minutes »). */
  eta?: { value: string; unit: string; label?: string };
  /** Carte qui déborde du bord droit, comme dans R1 (ex. <OpsMap variant="bare" … />). */
  aside?: ReactNode;
  className?: string;
};

const DASH = (c: string) => `repeating-linear-gradient(to bottom, ${c} 0 7px, transparent 7px 12px)`;

function Node({ state }: { state: TimelineStep["state"] }) {
  if (state === "todo") {
    return (
      <span className="relative z-10 flex size-[30px] shrink-0 items-center justify-center rounded-full border-2 border-white/[0.13] bg-(--k-night)">
        <span className="size-[12px] rounded-full bg-white/30" />
      </span>
    );
  }
  return (
    <span
      className={cx("relative z-10 flex size-[30px] shrink-0 items-center justify-center rounded-full border-2 bg-(--k-night)", state === "current" ? "border-white/50" : "border-white/25")}
      style={state === "current" ? { boxShadow: "0 0 14px rgba(255,255,255,0.32), inset 0 0 6px rgba(255,255,255,0.16)" } : undefined}
    >
      <span className="size-[13px] rounded-full bg-white" />
    </span>
  );
}

/**
 * Fil d'une intervention, d'après R1 : carte quasi noire (rayon 32), ligne verticale en pointillés,
 * nœuds = point blanc dans un anneau gris ; étape en cours = anneau plus clair avec halo ; à venir = anneaux éteints.
 */
export function InterventionTimeline({ steps, eta, aside, className }: InterventionTimelineProps) {
  return (
    <div className={cx("relative overflow-hidden rounded-[32px] bg-(--k-night) text-(--k-night-text)", className)}>
      {aside && (
        <div className="absolute inset-y-0 right-0 w-[54%]" style={{ maskImage: "linear-gradient(to right, transparent 0, black 58%)", WebkitMaskImage: "linear-gradient(to right, transparent 0, black 58%)" }}>
          {aside}
        </div>
      )}
      <ol className={cx("relative flex flex-col py-[34px] pr-6 pl-[38px]", !!aside && "max-w-[74%]")}>
        {steps.map((s, i) => {
          const last = i === steps.length - 1;
          const lit = s.state === "done";
          return (
            <li key={i} className={cx("relative flex items-start gap-[17px]", !last && "pb-[30px]")}>
              {!last && <span aria-hidden className="absolute top-[30px] bottom-0 left-[14.25px] w-[1.5px]" style={{ backgroundImage: DASH(lit ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.17)") }} />}
              <Node state={s.state} />
              <div className="min-w-0 flex-1 pt-[4px]">
                <div className={cx("text-[17px] leading-[22px]", s.state === "todo" ? "text-white/40" : "text-(--k-night-text)")}>{s.label}</div>
                {(s.detail || (aside && s.at)) && (
                  <div className={cx("mt-0.5 text-[13px] leading-[18px]", s.state === "todo" ? "text-white/25" : "text-(--k-night-muted)")}>
                    {aside && s.at && <span className="tabular-nums">{s.at}{s.detail ? " · " : ""}</span>}
                    {s.detail}
                  </div>
                )}
              </div>
              {!aside && s.at && <span className="pt-[6px] text-[13px] leading-[18px] text-(--k-night-muted) tabular-nums">{s.at}</span>}
            </li>
          );
        })}
      </ol>
      {eta && (
        <div className={cx("flex flex-col items-center pb-[30px]", aside ? "absolute right-[30px] bottom-0" : "ml-auto w-fit pr-[34px]")}>
          <span className="text-[20px] leading-none font-medium tabular-nums">{eta.value}</span>
          <span className="mt-1.5 text-[13px] leading-none text-(--k-night-muted)">{eta.unit}</span>
          {eta.label && <span className="mt-2 text-[11px] leading-none text-(--k-night-faint)">{eta.label}</span>}
        </div>
      )}
    </div>
  );
}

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
      <span className="relative z-10 flex size-[30px] shrink-0 items-center justify-center rounded-full border-2 border-(--k-surface3) bg-(--k-glass)">
        <span className="size-[12px] rounded-full bg-(--k-surface3)" />
      </span>
    );
  }
  return (
    <span
      className={cx("relative z-10 flex size-[30px] shrink-0 items-center justify-center rounded-full border-2 bg-(--k-glass)", state === "current" ? "border-(--k-text)" : "border-(--k-text)/30")}
      style={state === "current" ? { boxShadow: "0 0 0 5px var(--k-green-soft)" } : undefined}
    >
      <span className="size-[13px] rounded-full bg-(--k-text)" />
    </span>
  );
}

/**
 * Fil d'une intervention (structure de R1, en clair comme les concepts) : carte blanche (rayon 32), ligne verticale en
 * pointillés, nœuds = point encre dans un anneau ; étape en cours = anneau plein cerclé de vert pâle ; à venir = gris.
 */
export function InterventionTimeline({ steps, eta, aside, className }: InterventionTimelineProps) {
  return (
    <div className={cx("relative overflow-hidden rounded-[32px] bg-(--k-glass) text-(--k-text) shadow-(--k-shadow)", className)}>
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
              {!last && <span aria-hidden className="absolute top-[30px] bottom-0 left-[14.25px] w-[1.5px]" style={{ backgroundImage: DASH(lit ? "rgba(12,12,13,0.5)" : "rgba(12,12,13,0.16)") }} />}
              <Node state={s.state} />
              <div className="min-w-0 flex-1 pt-[4px]">
                <div className={cx("text-[17px] leading-[22px]", s.state === "todo" ? "text-(--k-faint)" : "text-(--k-text)")}>{s.label}</div>
                {(s.detail || (aside && s.at)) && (
                  <div className={cx("mt-0.5 text-[13px] leading-[18px]", s.state === "todo" ? "text-(--k-faint)" : "text-(--k-muted)")}>
                    {aside && s.at && <span className="tabular-nums">{s.at}{s.detail ? " · " : ""}</span>}
                    {s.detail}
                  </div>
                )}
              </div>
              {!aside && s.at && <span className="pt-[6px] text-[13px] leading-[18px] text-(--k-muted) tabular-nums">{s.at}</span>}
            </li>
          );
        })}
      </ol>
      {eta && (
        <div className={cx("flex flex-col items-center pb-[30px]", aside ? "absolute right-[22px] bottom-[18px] rounded-[18px] bg-white/92 px-4 pt-3 pb-3! shadow-(--k-shadow)" : "ml-auto w-fit pr-[34px]")}>
          <span className="text-[20px] leading-none font-medium tabular-nums">{eta.value}</span>
          <span className="mt-1.5 text-[13px] leading-none text-(--k-muted)">{eta.unit}</span>
          
        </div>
      )}
    </div>
  );
}

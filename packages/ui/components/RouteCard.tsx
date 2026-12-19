import type { ReactNode } from "react";
import { IconArrowUpRight } from "../icons";
import { cx } from "./cx";

type Figure = { value: string; unit: string };

export type RouteCardProps = {
  title: string;
  subtitle?: string;
  distance?: Figure | null;
  eta?: Figure | null;
  /** Lien d'itinéraire (ou `onRoute`). Sans l'un des deux, la pilule « Route » n'est pas affichée. */
  routeHref?: string;
  onRoute?: () => void;
  routeLabel?: string;
  routeHint?: string;
  /** Image ou carte posée à droite, facultative. */
  media?: ReactNode;
  className?: string;
};

function Disc({ f }: { f: Figure }) {
  return (
    <span className="flex size-[48px] shrink-0 flex-col items-center justify-center rounded-full bg-(--k-disc) leading-none text-white">
      <span className="text-[15px] font-semibold tabular-nums">{f.value}</span>
      <span className="mt-0.5 text-[11px] text-white/65">{f.unit}</span>
    </span>
  );
}

/**
 * Mini-carte incrustée de R8 et du concept Console (trajet du technicien) : fond PÊCHE, pastilles rondes gris-noir
 * (distance, durée), pilule noire « Route ». La version détaillée (carte + étapes) reste dans la fiche.
 */
export function RouteCard({ title, subtitle, distance, eta, routeHref, onRoute, routeLabel = "Route", routeHint, media, className }: RouteCardProps) {
  const pill = "flex h-[42px] items-center gap-5 rounded-full bg-(--k-disc) pr-4 pl-5 text-white outline-none focus-visible:ring-2 focus-visible:ring-(--k-text)/40 focus-visible:ring-offset-2";
  const inner = (
    <>
      <span className="flex flex-col leading-none">
        <span className="text-[14px] font-semibold">{routeLabel}</span>
        {routeHint && <span className="mt-1 text-[11px] text-white/65">{routeHint}</span>}
      </span>
      <IconArrowUpRight size={16} />
    </>
  );
  return (
    <div className={cx("relative flex min-h-[134px] flex-col justify-between gap-5 overflow-hidden rounded-[18px] bg-(--k-peach) p-3 text-(--k-text)", className)}>
      {media && <div className="pointer-events-none absolute inset-y-0 right-0 w-[44%]">{media}</div>}
      <div className="relative flex items-center gap-3">
        {distance && <Disc f={distance} />}
        <div className="min-w-0">
          <div className="truncate text-[16px] leading-tight font-semibold">{title}</div>
          {subtitle && <div className="mt-1 truncate text-[14px] leading-tight text-(--k-muted)">{subtitle}</div>}
        </div>
      </div>
      <div className="relative flex items-center gap-2">
        {eta && <Disc f={eta} />}
        {routeHref ? <a href={routeHref} className={pill}>{inner}</a> : onRoute ? <button type="button" onClick={onRoute} className={pill}>{inner}</button> : null}
      </div>
    </div>
  );
}

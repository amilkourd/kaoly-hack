"use client";
import type { InterventionStatus, Site } from "../types";
import { cx } from "./cx";

export type OpsMapPoint = {
  id: string;
  kind: "intervention" | "technicien";
  site: Site;
  lat: number;
  lng: number;
  label: string;
  status?: InterventionStatus;
};

export type OpsMapRoute = {
  site: Site;
  /** Tracé [lng, lat][] — le seul élément lumineux de la carte (R1). */
  path: [number, number][];
  eta?: { value: string; unit: string; label?: string };
};

export type OpsMapProps = {
  points: OpsMapPoint[];
  route?: OpsMapRoute;
  /** Token public Mapbox. Absent : fond de carte non chargé, état explicite, points en projection simple. */
  mapboxToken?: string;
  selectedId?: string;
  onSelect?: (id: string) => void;
  height?: number;
  className?: string;
};

const BOX: Record<Site, { w: number; s: number; e: number; n: number; name: string }> = {
  paris: { w: 2.2, s: 48.78, e: 2.5, n: 48.94, name: "Paris" },
  lyon: { w: 4.75, s: 45.68, e: 4.95, n: 45.82, name: "Lyon" },
};

const DOT: Record<InterventionStatus, string> = {
  nouveau: "bg-(--k-info)",
  a_valider: "bg-(--k-warning)",
  planifie: "bg-(--k-planned)",
  en_cours: "bg-(--k-progress)",
  termine: "bg-(--k-success)",
  probleme: "bg-(--k-danger)",
};

function Pane({ site, points, token, selectedId, onSelect, height, route }: { site: Site; points: OpsMapPoint[]; token?: string; selectedId?: string; onSelect?: (id: string) => void; height: number; route?: OpsMapRoute }) {
  const b = BOX[site];
  const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  const x = (lng: number) => ((lng - b.w) / (b.e - b.w)) * 100;
  const y = (lat: number) => ((merc(b.n) - merc(lat)) / (merc(b.n) - merc(b.s))) * 100;
  const bg = token
    ? `https://api.mapbox.com/styles/v1/mapbox/dark-v11/static/[${b.w},${b.s},${b.e},${b.n}]/640x480@2x?access_token=${encodeURIComponent(token)}&attribution=false&logo=false`
    : undefined;
  return (
    <div className="relative flex-1 overflow-hidden rounded-(--k-radius-inner) bg-(--k-surface2)" style={{ height }}>
      {bg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={bg} alt={`Carte de ${b.name}`} className="absolute inset-0 size-full object-cover opacity-70 grayscale" />
      ) : (
        <div className="absolute inset-0 bg-[linear-gradient(var(--k-border)_1px,transparent_1px),linear-gradient(90deg,var(--k-border)_1px,transparent_1px)] bg-size-[32px_32px] opacity-50" />
      )}
      {route && (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
          <polyline points={route.path.map(([lng, lat]) => `${x(lng)},${y(lat)}`).join(" ")} fill="none" stroke="var(--k-accent)" strokeOpacity={0.35} strokeWidth={6} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" style={{ filter: "blur(4px)" }} />
          <polyline points={route.path.map(([lng, lat]) => `${x(lng)},${y(lat)}`).join(" ")} fill="none" stroke="var(--k-accent)" strokeWidth={2.5} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
      {route?.eta && (
        <div className="absolute right-3 bottom-3 z-10 flex flex-col items-end rounded-xl bg-(--k-bg)/70 px-3 py-1.5 backdrop-blur-md">
          <span className="text-2xl font-semibold text-(--k-text) tabular-nums">{route.eta.value}</span>
          <span className="text-[10px] text-(--k-muted)">{route.eta.unit}{route.eta.label ? ` · ${route.eta.label}` : ""}</span>
        </div>
      )}
      <span className="absolute top-2 left-2 rounded bg-(--k-bg)/80 px-1.5 py-0.5 text-[11px] font-semibold text-(--k-text)">{b.name}</span>
      {points.map((p) => {
        const left = x(p.lng);
        const top = y(p.lat);
        if (left < 0 || left > 100 || top < 0 || top > 100) return null;
        const sel = selectedId === p.id;
        const dot = p.kind === "technicien"
          ? "size-3 rotate-45 rounded-[2px] border border-(--k-bg) bg-(--k-text) shadow-[0_0_10px_var(--k-accent-glow)]"
          : cx("size-3 rounded-full border border-(--k-bg)", p.status ? DOT[p.status] : "bg-(--k-muted)");
        const Comp = onSelect ? "button" : "span";
        return (
          <Comp
            key={p.id}
            {...(onSelect ? { type: "button" as const, onClick: () => onSelect(p.id) } : {})}
            title={p.label}
            aria-label={p.label}
            className={cx("absolute -translate-x-1/2 -translate-y-1/2 p-1", sel && "z-10")}
            style={{ left: `${left}%`, top: `${top}%` }}
          >
            <span className={cx("block", dot, sel && "ring-2 ring-(--k-accent) ring-offset-1 ring-offset-(--k-bg)")} />
          </Comp>
        );
      })}
    </div>
  );
}

/** Carte des opérations Paris + Lyon. Sans token Mapbox : pas de fond de carte, mention explicite. */
export function OpsMap({ points, route, mapboxToken, selectedId, onSelect, height = 280, className }: OpsMapProps) {
  return (
    <div className={cx("flex flex-col gap-2 rounded-(--k-radius-card) border border-(--k-border) bg-(--k-surface) p-1.5", className)}>
      <div className="flex gap-2">
        {(["paris", "lyon"] as Site[]).map((s) => (
          <Pane key={s} site={s} points={points.filter((p) => p.site === s)} token={mapboxToken} selectedId={selectedId} onSelect={onSelect} height={height} route={route?.site === s ? route : undefined} />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3 px-1 text-[11px] text-(--k-muted)">
        <span className="inline-flex items-center gap-1"><span className="size-2 rotate-45 bg-(--k-text)" /> technicien</span>
        <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-(--k-warning)" /> à valider</span>
        <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-(--k-progress)" /> en cours</span>
        <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-(--k-success)" /> terminé</span>
        {!mapboxToken && <span className="ml-auto text-(--k-faint)">Fond de carte indisponible : token Mapbox non configuré (positions en projection simple)</span>}
      </div>
    </div>
  );
}

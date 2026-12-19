"use client";
import type { InterventionStatus, Site } from "../types";
import { boxOf, fitBox, project, staticMapTiles, useBoxSize, type GeoBox, type GeoPad } from "./mapGeo";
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
  /** Tracé [lng, lat][]. */
  path: [number, number][];
  eta?: { value: string; unit: string; label?: string };
};

export type OpsMapProps = {
  points: OpsMapPoint[];
  route?: OpsMapRoute;
  /** Token public Mapbox. Absent : fond de carte non chargé, état explicite, positions en projection seule. */
  mapboxToken?: string;
  selectedId?: string;
  onSelect?: (id: string) => void;
  height?: number;
  /** Villes affichées (défaut : Paris et Lyon). */
  sites?: Site[];
  /** card = carte complète dans sa carte blanche · bare = carte seule, remplit son parent. */
  variant?: "card" | "bare";
  /** site = toute l'agglomération · route = cadré sur le trajet (départ → client) avec une marge. */
  focus?: "site" | "route";
  className?: string;
};

export const SITE_BOX: Record<Site, GeoBox & { name: string }> = {
  paris: { w: 2.2, s: 48.78, e: 2.5, n: 48.94, name: "Paris" },
  lyon: { w: 4.75, s: 45.68, e: 4.95, n: 45.82, name: "Lyon" },
};

const INK = "#353434";

function Pane({ site, points, token, selectedId, onSelect, route, focus, bare }: { site: Site; points: OpsMapPoint[]; token?: string; selectedId?: string; onSelect?: (id: string) => void; route?: OpsMapRoute; focus: "site" | "route"; bare: boolean }) {
  const b = SITE_BOX[site];
  const [ref, size] = useBoxSize<HTMLDivElement>();
  const onRoute = focus === "route" && !!route && route.path.length > 1;
  let inner = null;
  if (size) {
    const { w: W, h: H } = size;
    const box = (onRoute ? boxOf(route!.path) : null) ?? b;
    // Le trajet est toujours entier dans le cadre, avec une marge ; le bas est laissé au chiffre d'arrivée.
    const pad: GeoPad = !onRoute ? { l: 24, r: 24, t: 24, b: 24 } : { l: Math.max(36, W * 0.14), r: Math.max(36, W * 0.14), t: Math.max(36, H * 0.16), b: Math.max(48, H * (route!.eta && !bare ? 0.36 : 0.18)) };
    const v = fitBox(box, W, H, pad, onRoute ? 14.5 : 13);
    const p = project(v, W, H);
    const tiles = token ? staticMapTiles(token, "light-v11", v, W, H, 2) : [];
    const line = route?.path.map(([lng, lat]) => `${p.x(lng).toFixed(1)},${p.y(lat).toFixed(1)}`).join(" ");
    const start = route?.path[0];
    const next = route?.path[1];
    const end = route?.path[route.path.length - 1];
    const heading = start && next ? Math.round((Math.atan2(p.y(next[1]) - p.y(start[1]), p.x(next[0]) - p.x(start[0])) * 180) / Math.PI + 90) : 0;
    inner = (
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: W, height: H }}>
        {tiles.map((t, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={t.url} src={t.url} alt={i === 0 ? `Map of ${b.name}` : ""} className="absolute max-w-none" style={{ left: t.left, top: t.top, width: t.width, height: t.height, filter: "saturate(0.55) contrast(0.96)" }} />
        ))}
        {route && line && (
          <svg viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 size-full" aria-hidden>
            <polyline points={line} fill="none" stroke="#fff" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={line} fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
        {route && end && (
          <span className="pointer-events-none absolute flex size-[24px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-(--k-shadow-lift)" style={{ left: p.x(end[0]), top: p.y(end[1]) }}>
            <span className="size-[11px] rounded-full" style={{ background: INK }} />
          </span>
        )}
        {route && start && (
          <span className="pointer-events-none absolute flex size-[30px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full shadow-(--k-shadow-lift)" style={{ left: p.x(start[0]), top: p.y(start[1]), background: INK }}>
            <svg viewBox="0 0 24 24" className="size-[16px]" style={{ rotate: `${heading}deg` }} aria-hidden>
              <path d="M12 3.2 19.4 20.2 12 16.4 4.6 20.2Z" fill="#fff" />
            </svg>
          </span>
        )}
        {points.map((pt) => {
          const left = p.x(pt.lng);
          const top = p.y(pt.lat);
          if (left < 0 || left > W || top < 0 || top > H) return null;
          const sel = selectedId === pt.id;
          const tone = pt.status === "probleme" ? "var(--k-danger)" : pt.status === "en_cours" ? "var(--k-green-ink)" : pt.status === "termine" ? "var(--k-faint)" : INK;
          const mark =
            pt.kind === "technicien" ? (
              <span className="flex size-[22px] items-center justify-center rounded-full" style={{ background: INK }}>
                <svg viewBox="0 0 12 12" className="size-[10px]" aria-hidden><path d="M6 1.2 11 10.6 6 8.4 1 10.6Z" fill="#fff" /></svg>
              </span>
            ) : (
              <span className="block size-[13px] rounded-full border-[2.5px] border-white shadow-(--k-shadow-lift)" style={{ background: tone }} />
            );
          const body = <span className={cx("flex size-[30px] items-center justify-center rounded-full", sel && "bg-white shadow-(--k-shadow-lift)")}>{mark}</span>;
          const style = { left, top };
          const cls = cx("absolute -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-(--k-text)/60", sel && "z-10");
          return onSelect ? (
            <button key={pt.id} type="button" onClick={() => onSelect(pt.id)} title={pt.label} aria-label={pt.label} aria-pressed={sel} className={cls} style={style}>{body}</button>
          ) : (
            <span key={pt.id} title={pt.label} role="img" aria-label={pt.label} className={cls} style={style}>{body}</span>
          );
        })}
      </div>
    );
  }
  return (
    <div ref={ref} className="relative size-full min-w-0 flex-1 overflow-hidden bg-(--k-surface2)">
      {inner}
      {!bare && <span className="absolute top-5 left-6 rounded-full bg-white/85 px-3 py-1.5 text-[13px] leading-none font-medium text-(--k-text)">{b.name}</span>}
      {token && <span className="pointer-events-none absolute right-3 bottom-2 text-[9px] leading-none text-(--k-text)/40">© Mapbox © OpenStreetMap</span>}
      {!bare && route?.eta && (
        <div className="pointer-events-none absolute bottom-5 left-5 flex flex-col rounded-[22px] bg-white/92 px-5 py-4 text-(--k-text) shadow-(--k-shadow)">
          <span className="text-[14px] leading-tight text-(--k-muted)">{route.eta.label ?? "Arrival"}</span>
          <span className="mt-1.5 flex items-baseline gap-1.5 font-display font-medium tracking-[-0.02em]">
            <span className="text-[34px] leading-[0.9] tabular-nums">{route.eta.value}</span>
            <span className="text-[17px]">{route.eta.unit}</span>
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Carte des opérations, CLAIRE (les concepts n'ont plus d'instrument sombre) : fond Mapbox « light » désaturé demandé à la
 * taille exacte du conteneur (jamais agrandi, jamais recadré au hasard), libellés réduits, UN tracé encre à liseré blanc
 * cadré en entier avec une marge, technicien = rond noir, intervention = point cerclé de blanc. Image statique,
 * projection Mercator calculée dans `mapGeo`.
 */
export function OpsMap({ points, route, mapboxToken, selectedId, onSelect, height = 280, sites, variant = "card", focus = "site", className }: OpsMapProps) {
  if (variant === "bare") {
    const s = route?.site ?? sites?.[0] ?? "paris";
    return (
      <div className={cx("size-full", className)}>
        <Pane site={s} points={points.filter((p) => p.site === s)} token={mapboxToken} selectedId={selectedId} onSelect={onSelect} route={route?.site === s ? route : undefined} focus={focus} bare />
      </div>
    );
  }
  const list = sites ?? (["paris", "lyon"] as Site[]);
  return (
    <div className={cx("overflow-hidden rounded-[32px] bg-(--k-glass) text-(--k-text) shadow-(--k-shadow)", className)} title="Black disc: technician · dot: job (green: in progress, red: issue)">
      <div className="flex gap-[3px] bg-(--k-glass)" style={{ height }}>
        {list.map((s) => (
          <Pane key={s} site={s} points={points.filter((p) => p.site === s)} token={mapboxToken} selectedId={selectedId} onSelect={onSelect} route={route?.site === s ? route : undefined} focus={route?.site === s ? focus : "site"} bare={false} />
        ))}
      </div>
      {!mapboxToken && <p className="px-6 py-3 text-[13px] text-(--k-muted)">Map background unavailable: Mapbox token not configured.</p>}
    </div>
  );
}

"use client";
import type { CSSProperties } from "react";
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
  /** Token public Mapbox. Absent : fond de carte non chargé, état explicite, positions en projection seule. */
  mapboxToken?: string;
  selectedId?: string;
  onSelect?: (id: string) => void;
  height?: number;
  /** Villes affichées (défaut : Paris et Lyon). */
  sites?: Site[];
  /** card = carte sombre complète (R3) · bare = carte seule, remplit son parent (à glisser dans InterventionTimeline `aside`, R1). */
  variant?: "card" | "bare";
  /** site = toute l'agglomération · route = cadré sur le trajet (échelle de rue, comme R1/R3). */
  focus?: "site" | "route";
  className?: string;
};

const BOX: Record<Site, { w: number; s: number; e: number; n: number; name: string }> = {
  paris: { w: 2.2, s: 48.78, e: 2.5, n: 48.94, name: "Paris" },
  lyon: { w: 4.75, s: 45.68, e: 4.95, n: 45.82, name: "Lyon" },
};

/* Web Mercator normalisé (0..1), tuiles de 512 px comme l'API Static Images. */
const mx = (lng: number) => (lng + 180) / 360;
const my = (lat: number) => {
  const r = (lat * Math.PI) / 180;
  return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2;
};
const invY = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;

type View = { lng: number; lat: number; zoom: number; cx: number; cy: number; scale: number };

type Pad = { l: number; r: number; t: number; b: number };

/** Cadre `box` dans la zone utile (image W×H moins les marges), marges éventuellement asymétriques. */
function fit(box: { w: number; s: number; e: number; n: number }, W: number, H: number, pad: Pad, maxZoom: number): View {
  const dx = Math.max(mx(box.e) - mx(box.w), 1e-6);
  const dy = Math.max(my(box.s) - my(box.n), 1e-6);
  const zoom = Math.round(Math.min(maxZoom, Math.log2((W - pad.l - pad.r) / (dx * 512)), Math.log2((H - pad.t - pad.b) / (dy * 512))) * 100) / 100;
  const scale = 512 * 2 ** zoom;
  const cx = (mx(box.w) + mx(box.e)) / 2 - (pad.l - pad.r) / (2 * scale);
  const cy = (my(box.n) + my(box.s)) / 2 - (pad.t - pad.b) / (2 * scale);
  return { lng: cx * 360 - 180, lat: invY(cy), zoom, cx, cy, scale };
}

const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(3)}%`;

const ROUTE = "#46cdd6";

function Pane({ site, points, token, selectedId, onSelect, route, focus, bare, single }: { site: Site; points: OpsMapPoint[]; token?: string; selectedId?: string; onSelect?: (id: string) => void; route?: OpsMapRoute; focus: "site" | "route"; bare: boolean; single: boolean }) {
  const b = BOX[site];
  const [W, H] = bare ? [320, 640] : single ? [1040, 520] : [640, 520];
  let box: { w: number; s: number; e: number; n: number } = b;
  if (focus === "route" && route && route.path.length > 1) {
    const lngs = route.path.map((p) => p[0]);
    const lats = route.path.map((p) => p[1]);
    box = { w: Math.min(...lngs), e: Math.max(...lngs), s: Math.min(...lats), n: Math.max(...lats) };
  }
  // bare : la moitié gauche se fond dans la carte (R1) et le chiffre occupe le bas → le trajet est cadré à droite, en haut.
  const pad: Pad = focus !== "route" ? { l: 24, r: 24, t: 24, b: 24 } : bare ? { l: 168, r: 40, t: 70, b: 130 } : { l: 90, r: 90, t: 70, b: 150 };
  const v = fit(box, W, H, pad, focus === "route" ? 14.5 : 13);
  const px = (lng: number) => W / 2 + (mx(lng) - v.cx) * v.scale;
  const py = (lat: number) => H / 2 + (my(lat) - v.cy) * v.scale;
  // Échelle de rue : navigation-night (routes larges gris foncé, R1). Vue d'ensemble : dark-v11 (routes à peine visibles, R3).
  const street = focus === "route" && !!route;
  const bg = token
    ? `https://api.mapbox.com/styles/v1/mapbox/${street ? "navigation-night-v1" : "dark-v11"}/static/${v.lng.toFixed(5)},${v.lat.toFixed(5)},${v.zoom},0/${W}x${H}@2x?access_token=${encodeURIComponent(token)}&attribution=false&logo=false`
    : undefined;
  const line = route?.path.map(([lng, lat]) => `${px(lng).toFixed(1)},${py(lat).toFixed(1)}`).join(" ");
  const start = route?.path[0];
  const next = route?.path[1];
  const end = route?.path[route.path.length - 1];
  const heading = start && next ? Math.round((Math.atan2(py(next[1]) - py(start[1]), px(next[0]) - px(start[0])) * 180) / Math.PI + 90) : 0;
  const cover: CSSProperties = { aspectRatio: `${W} / ${H}`, width: `max(100cqw, calc(100cqh * ${W} / ${H}))` };

  return (
    <div className="relative size-full min-w-0 flex-1 overflow-hidden bg-(--k-night)" style={{ containerType: "size" }}>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" style={cover}>
        {bg && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={bg} alt={`Map of ${b.name}`} className={cx("absolute inset-0 size-full", street ? "opacity-50" : "opacity-75")} style={{ filter: street ? "grayscale(1) contrast(1.15)" : "grayscale(1) brightness(0.8) contrast(1.25)" }} />
        )}
        {route && line && (
          <svg viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 size-full" aria-hidden>
            <polyline points={line} fill="none" stroke={ROUTE} strokeOpacity={0.28} strokeWidth={18} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" style={{ filter: "blur(5px)" }} />
            <polyline points={line} fill="none" stroke={ROUTE} strokeWidth={6.5} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
        {route && end && (
          <span className="pointer-events-none absolute flex size-[26px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[2.5px] border-white/45 bg-(--k-night)/60" style={{ left: pct(px(end[0]), W), top: pct(py(end[1]), H) }}>
            <span className="size-[11px] rounded-full bg-white" />
          </span>
        )}
        {route && start && (
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute size-[26px] -translate-x-1/2 -translate-y-1/2 drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]" style={{ left: pct(px(start[0]), W), top: pct(py(start[1]), H), rotate: `${heading}deg` }} aria-hidden>
            <path d="M12 3.2 19.4 20.2 12 16.4 4.6 20.2Z" fill="#fff" stroke="#fff" strokeWidth={1.4} strokeLinejoin="round" />
          </svg>
        )}
        {points.map((p) => {
          const left = (px(p.lng) / W) * 100;
          const top = (py(p.lat) / H) * 100;
          if (left < 0 || left > 100 || top < 0 || top > 100) return null;
          const sel = selectedId === p.id;
          const tone = p.status === "probleme" ? "bg-(--k-danger)" : p.status === "en_cours" ? "bg-(--k-accent)" : p.status === "termine" ? "bg-white/45" : "bg-white";
          const mark =
            p.kind === "technicien" ? (
              <svg viewBox="0 0 12 12" className="size-[11px]" aria-hidden><path d="M6 1.2 11 10.6H1Z" fill="#fff" stroke="#fff" strokeWidth={1} strokeLinejoin="round" /></svg>
            ) : (
              <span className={cx("block size-[8px] rounded-full", tone)} />
            );
          const inner = <span className={cx("flex size-[22px] items-center justify-center rounded-full", sel && "border-2 border-white/60 bg-(--k-night)/50")}>{mark}</span>;
          const style = { left: `${left.toFixed(3)}%`, top: `${top.toFixed(3)}%` };
          const cls = cx("absolute -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/80", sel && "z-10");
          return onSelect ? (
            <button key={p.id} type="button" onClick={() => onSelect(p.id)} title={p.label} aria-label={p.label} aria-pressed={sel} className={cls} style={style}>{inner}</button>
          ) : (
            <span key={p.id} title={p.label} role="img" aria-label={p.label} className={cls} style={style}>{inner}</span>
          );
        })}
      </div>
      {!bare && <span className="absolute top-[18px] left-[22px] text-[10px] leading-none font-medium tracking-[0.16em] text-white/55 uppercase">{b.name}</span>}
      {!bare && route?.eta && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col bg-linear-to-t from-(--k-night) via-(--k-night)/70 to-transparent px-[22px] pt-12 pb-[18px] text-(--k-night-text)">
          <span className="text-[14px] leading-tight text-(--k-night-muted)">{route.eta.label ?? "Arrival"}</span>
          <span className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-[36px] leading-[0.9] font-medium tracking-[-0.03em] tabular-nums">{route.eta.value}</span>
            <span className="text-[14px] font-medium">{route.eta.unit}</span>
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Carte des opérations, d'après R1/R3 : instrument sombre, routes à peine visibles, UN tracé turquoise épais avec halo,
 * curseur blanc du technicien, arrivée en nœud blanc cerclé, gros chiffre en bas, minuscule légende en capitales.
 * Fond : styles Mapbox désaturés et assombris (dark-v11 en vue d'ensemble, navigation-night à l'échelle de la rue), image statique, projection Mercator calculée ici.
 */
export function OpsMap({ points, route, mapboxToken, selectedId, onSelect, height = 280, sites, variant = "card", focus = "site", className }: OpsMapProps) {
  if (variant === "bare") {
    const s = route?.site ?? sites?.[0] ?? "paris";
    return (
      <div className={cx("size-full", className)}>
        <Pane site={s} points={points.filter((p) => p.site === s)} token={mapboxToken} selectedId={selectedId} onSelect={onSelect} route={route?.site === s ? route : undefined} focus={focus} bare single />
      </div>
    );
  }
  const list = sites ?? (["paris", "lyon"] as Site[]);
  return (
    <div className={cx("overflow-hidden rounded-[32px] bg-(--k-night) text-(--k-night-text)", className)}>
      <div className="flex gap-px bg-white/10" style={{ height }}>
        {list.map((s) => (
          <Pane key={s} site={s} points={points.filter((p) => p.site === s)} token={mapboxToken} selectedId={selectedId} onSelect={onSelect} route={route?.site === s ? route : undefined} focus={route?.site === s ? focus : "site"} bare={false} single={list.length === 1} />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 px-[22px] py-[13px] text-[10px] leading-none font-medium tracking-[0.14em] text-(--k-night-muted) uppercase">
        <span className="inline-flex items-center gap-1.5"><svg viewBox="0 0 12 12" className="size-[9px]" aria-hidden><path d="M6 1.2 11 10.6H1Z" fill="#fff" /></svg>Technician</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-[7px] rounded-full bg-white" />Job</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-[7px] rounded-full bg-(--k-accent)" />In progress</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-[7px] rounded-full bg-(--k-danger)" />Issue</span>
        <span className="ml-auto tracking-normal normal-case text-(--k-night-faint)">
          {mapboxToken ? "© Mapbox © OpenStreetMap" : "Map background unavailable: Mapbox token not configured (positions in plain projection)"}
        </span>
      </div>
    </div>
  );
}

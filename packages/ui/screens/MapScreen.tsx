"use client";
/**
 * MapScreen — l'onglet Map : la carte en grand dans le cadre, sur un fond CLAIR qui s'accorde au reste.
 *
 * Sur la carte : les LIEUX des interventions du jour (pastilles rondes teintées à icône, par famille de panne) et l'agence
 * (rond noir). Aucun technicien n'est posé comme s'il était localisé en direct : cette donnée n'existe pas. Un clic sur une
 * intervention ouvre la carte de R8 : avatar et nom du technicien affecté, panne, créneau, mini-carte pêche (distance,
 * durée, « Route »), et un trait pointillé agence → client. Aucune phrase d'explication ni de légende rédigée.
 * Aucune donnée, aucun appel réseau autre que l'image du fond (Mapbox Static Images, si `mapboxToken`).
 * À poser dans `ScreenShell active="map"`.
 *
 * Les formes des props suivent `apps/web/lib/frost/map.ts` (`MapJob`, `MapTechnician`, `MapRoute`) : branchement direct.
 * `technicians` ne sert qu'à nommer le technicien affecté dans la carte ouverte, et à déduire les agences si `agencies`
 * n'est pas fourni (les techniciens du cas portent les coordonnées de leur agence).
 * Tout est optionnel : sans `routes` pas de distance ni de durée, sans `onOpen` pas de ↗, sans `onRoute` ni `href` pas de
 * pilule « Route », sans `mapboxToken` les points restent placés sur un fond uni.
 */
import type { InterventionStatus, Site } from "../types";
import { IconClose, IconHome, IconMap } from "../icons";
import { FaultIcon, type FaultKey } from "../components/FaultIcon";
import { InterventionRow } from "../components/InterventionRow";
import { SITE_BOX } from "../components/OpsMap";
import { RouteCard } from "../components/RouteCard";
import { boxOf, fitBox, project, staticMapTiles, useBoxSize, type GeoPad } from "../components/mapGeo";
import { cx } from "../components/cx";
import { EmptyState } from "./ScreenShell";

export type MapScreenTechnician = { id: string; name: string; site: Site; lat: number; lng: number; src?: string | null; jobsToday?: number };
export type MapScreenJob = {
  id: string;
  client: string;
  city?: string | null;
  site: Site;
  lat: number;
  lng: number;
  /** La panne ou la machine en mots humains + sa famille d'icône. */
  issue: { icon: FaultKey; label: string; kind?: "confirmed" | "possible" | "machine" | "unknown" };
  status?: InterventionStatus;
  statusLabel?: string;
  /** Créneau déjà mis en forme. */
  slot?: string | null;
  technicianId?: string | null;
};
export type MapScreenAgency = { site: Site; lat: number; lng: number; techniciansWorking?: number };
export type MapScreenRoute = {
  jobId: string;
  technicianId?: string | null;
  from: { lat: number; lng: number };
  to: { lat: number; lng: number };
  distanceKm?: number | null;
  etaMin?: number | null;
  /** Lien d'itinéraire externe (facultatif). */
  href?: string | null;
};

export type MapScreenProps = {
  jobs: MapScreenJob[];
  /** Sert à nommer le technicien affecté dans la carte ouverte. Jamais posé sur la carte. */
  technicians: MapScreenTechnician[];
  /** Agences (rond noir). Absent : déduites des positions des techniciens. */
  agencies?: MapScreenAgency[];
  routes?: MapScreenRoute[];
  /** Villes affichées, une carte par ville (défaut : celles qui ont des points, sinon Paris). */
  sites?: Site[];
  selectedId?: string | null;
  /** null = fermer la carte ouverte. */
  onSelect?: (id: string | null) => void;
  /** ↗ : ouvre la fiche de l'intervention. */
  onOpen?: (id: string) => void;
  onRoute?: (id: string) => void;
  mapboxToken?: string;
  loading?: boolean;
  className?: string;
};

const INK = "#353434";
const RING = "rounded-full border-[3px] border-white shadow-[0_2px_10px_rgba(40,50,70,0.22)]";

function Pane({ site, jobs, agencies, route, selectedId, onSelect, token, shiftForCard }: { site: Site; jobs: MapScreenJob[]; agencies: MapScreenAgency[]; route: MapScreenRoute | null; selectedId?: string | null; onSelect?: (id: string | null) => void; token?: string; shiftForCard: boolean }) {
  const [ref, size] = useBoxSize<HTMLDivElement>();
  const name = SITE_BOX[site].name;
  let inner = null;
  if (size) {
    const { w: W, h: H } = size;
    const pts: [number, number][] = [...jobs.map((j) => [j.lng, j.lat] as [number, number]), ...agencies.map((t) => [t.lng, t.lat] as [number, number])];
    const box = boxOf(pts) ?? SITE_BOX[site];
    const pad: GeoPad = { l: shiftForCard ? Math.min(W * 0.5, 490) : 70, r: 70, t: 80, b: 90 };
    const v = fitBox(box, W, H, pad, 13);
    const p = project(v, W, H);
    const tiles = token ? staticMapTiles(token, "light-v11", v, W, H, 2) : [];
    inner = (
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: W, height: H }}>
        {tiles.map((t, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={t.url} src={t.url} alt={i === 0 ? `Map of ${name}` : ""} className="absolute max-w-none" style={{ left: t.left, top: t.top, width: t.width, height: t.height, filter: "saturate(0.5) contrast(0.95)" }} />
        ))}
        {onSelect && <button type="button" aria-label="Close the card" tabIndex={-1} onClick={() => onSelect(null)} className="absolute inset-0 cursor-default" />}
        {route && (
          <svg viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 size-full" aria-hidden>
            <line x1={p.x(route.from.lng)} y1={p.y(route.from.lat)} x2={p.x(route.to.lng)} y2={p.y(route.to.lat)} stroke="#fff" strokeWidth={9} strokeLinecap="round" />
            <line x1={p.x(route.from.lng)} y1={p.y(route.from.lat)} x2={p.x(route.to.lng)} y2={p.y(route.to.lat)} stroke={INK} strokeWidth={3.5} strokeLinecap="round" strokeDasharray="1 9" />
          </svg>
        )}
        {agencies.map((a) => {
          const label = `${name} agency${a.techniciansWorking ? ` · ${a.techniciansWorking} technicians` : ""}`;
          return (
            <span key={`${a.lat}:${a.lng}`} role="img" aria-label={label} title={label} className={cx(RING, "absolute flex size-[46px] -translate-x-1/2 -translate-y-1/2 items-center justify-center bg-(--k-rail) text-white")} style={{ left: p.x(a.lng), top: p.y(a.lat) }}>
              <IconHome size={20} />
            </span>
          );
        })}
        {jobs.map((j) => {
          const sel = j.id === selectedId;
          const label = `${j.client} · ${j.issue.label}`;
          const mark = <FaultIcon kind={j.issue.icon} size={sel ? 50 : 42} className={cx(RING, sel && "border-(--k-rail)!")} />;
          const style = { left: p.x(j.lng), top: p.y(j.lat) };
          const cls = cx("absolute -translate-x-1/2 -translate-y-1/2 rounded-full outline-none transition-transform focus-visible:ring-2 focus-visible:ring-(--k-text)/60 focus-visible:ring-offset-2", sel ? "z-20" : "z-10 hover:scale-110");
          return onSelect ? (
            <button key={j.id} type="button" title={label} aria-label={label} aria-pressed={sel} onClick={() => onSelect(sel ? null : j.id)} className={cls} style={style}>{mark}</button>
          ) : (
            <span key={j.id} title={label} className={cls} style={style}>{mark}</span>
          );
        })}
      </div>
    );
  }
  return (
    <div ref={ref} className="relative min-w-0 flex-1 overflow-hidden bg-(--k-surface2)">
      {inner}
      <span className="pointer-events-none absolute top-5 right-5 rounded-full bg-white/90 px-4 py-2 font-display text-[15px] leading-none font-semibold text-(--k-text) shadow-(--k-shadow)">{name}</span>
      {token && <span className="pointer-events-none absolute right-4 bottom-2 text-[9px] leading-none text-(--k-text)/40">© Mapbox © OpenStreetMap</span>}
    </div>
  );
}

export function MapScreen({ jobs, technicians, agencies, routes, sites, selectedId, onSelect, onOpen, onRoute, mapboxToken, loading, className }: MapScreenProps) {
  const bases: MapScreenAgency[] = agencies ?? [...new Map(technicians.map((t) => [`${t.site}:${t.lat.toFixed(4)}:${t.lng.toFixed(4)}`, t])).entries()].map(([k, t]) => ({ site: t.site, lat: t.lat, lng: t.lng, techniciansWorking: technicians.filter((x) => `${x.site}:${x.lat.toFixed(4)}:${x.lng.toFixed(4)}` === k).length }));
  const present = (["paris", "lyon"] as Site[]).filter((s) => jobs.some((j) => j.site === s) || bases.some((t) => t.site === s));
  const list = sites?.length ? sites : present.length ? present : (["paris"] as Site[]);
  const job = jobs.find((j) => j.id === selectedId) ?? null;
  const route = job ? routes?.find((r) => r.jobId === job.id) ?? null : null;
  const tech = job?.technicianId ? technicians.find((t) => t.id === job.technicianId) ?? null : null;
  const empty = !loading && jobs.length === 0;
  return (
    <div className={cx("h-full min-h-[480px] p-5 pl-0", className)}>
      <div className="relative flex h-full gap-[3px] overflow-hidden rounded-[34px] bg-(--k-glass) shadow-(--k-shadow)">
        {list.map((s, i) => (
          <Pane key={s} site={s} jobs={jobs.filter((j) => j.site === s)} agencies={bases.filter((t) => t.site === s)} route={route && job?.site === s ? route : null} selectedId={selectedId} onSelect={onSelect} token={mapboxToken} shiftForCard={!!job && i === 0} />
        ))}

        {(loading || empty) && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="rounded-[28px] bg-white/92 px-10 py-2 shadow-(--k-shadow)"><EmptyState icon={<IconMap size={28} />} label={loading ? "Loading" : "No jobs today"} className="min-h-[120px]!" /></div>
          </div>
        )}

        {job && (
          <div role="list" aria-label="Selected job" className="absolute top-5 left-5 w-[min(400px,calc(100%-40px))]">
            <InterventionRow
              client={job.client}
              site={job.site}
              predictedFault={job.issue.label}
              status={job.status ?? "nouveau"}
              statusLabel={job.statusLabel}
              time={job.slot ?? undefined}
              technician={tech ? { id: tech.id, name: tech.name, src: tech.src } : undefined}
              fault={job.issue.icon}
              onOpen={onOpen ? () => onOpen(job.id) : undefined}
              avatar={tech ? undefined : onSelect ? (
                <button type="button" aria-label="Close" onClick={() => onSelect(null)} className="flex size-[50px] shrink-0 items-center justify-center rounded-full bg-(--k-surface2) text-(--k-text) outline-none hover:bg-(--k-surface3) focus-visible:ring-2 focus-visible:ring-(--k-text)/40"><IconClose size={20} /></button>
              ) : undefined}
              footer={
                <RouteCard
                  title={job.client}
                  subtitle={job.city ?? undefined}
                  distance={route?.distanceKm != null ? { value: route.distanceKm.toFixed(1), unit: "km" } : null}
                  eta={route?.etaMin != null ? { value: String(route.etaMin), unit: "min" } : null}
                  routeHref={route?.href ?? undefined}
                  onRoute={!route?.href && onRoute ? () => onRoute(job.id) : undefined}
                />
              }
            />
          </div>
        )}

        <div className="pointer-events-none absolute bottom-5 left-5 flex items-center gap-5 rounded-full bg-white/92 py-2.5 pr-5 pl-3 text-[14px] leading-none text-(--k-muted) shadow-(--k-shadow)">
          <span className="flex items-center gap-2"><FaultIcon kind="cooling" size={26} />Job</span>
          <span className="flex items-center gap-2"><span className="flex size-[26px] items-center justify-center rounded-full bg-(--k-rail) text-white"><IconHome size={13} /></span>Agency</span>
        </div>
      </div>
    </div>
  );
}

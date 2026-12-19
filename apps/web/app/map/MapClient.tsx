"use client";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Notice, OpsMap, Page, PageHeader, Panel, RoleSwitcher, StatusPill, type OpsMapPoint, type OpsMapRoute } from "@kaoly/ui";
import { FrostShell } from "../bureau/_components/FrostShell";
import { DEMO_ROLES, isDemoRole, readStoredRole, storeRole, type DemoRole } from "../bureau/_lib/roles";
import { niceDay } from "../bureau/_lib/data";
import { useMapData } from "../../lib/frost/map";

const MAPBOX = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

export function MapClient() {
  const params = useSearchParams();
  const [role, setRole] = useState<DemoRole>("bureau_paris");
  useEffect(() => {
    const q = params.get("role");
    const r = isDemoRole(q) ? q : readStoredRole();
    if (r) setRole(r);
  }, [params]);
  const pick = (id: string) => {
    if (!isDemoRole(id)) return;
    setRole(id);
    storeRole(id);
  };

  const m = useMapData(role);
  const [selected, setSelected] = useState<string | null>(null);
  const job = m.jobs.find((j) => j.id === selected) ?? null;
  const route = job ? m.routes.find((r) => r.jobId === job.id) ?? null : null;

  const points: OpsMapPoint[] = useMemo(
    () => [
      ...m.jobs.map((j) => ({ id: j.id, kind: "intervention" as const, site: j.site, lat: j.lat, lng: j.lng, label: `${j.client} · ${j.issue.label}`, status: j.status })),
      ...m.technicians.map((t) => ({ id: `tech-${t.id}`, kind: "technicien" as const, site: t.site, lat: t.lat, lng: t.lng, label: `${t.name} · home base` })),
    ],
    [m.jobs, m.technicians],
  );
  const opsRoute: OpsMapRoute | undefined = route && job
    ? { site: job.site, path: [[route.from.lng, route.from.lat], [route.to.lng, route.to.lat]], eta: route.etaMin != null ? { value: String(route.etaMin), unit: "min", label: "planned travel" } : { value: route.distanceKm.toFixed(1), unit: "km", label: "straight line from base" } }
    : undefined;
  const sites = role === "ceo" ? (["paris", "lyon"] as const) : ([role === "bureau_lyon" ? "lyon" : "paris"] as const);

  return (
    <FrostShell active="map">
      <Page>
        <PageHeader title="Map" subtitle={m.day ? niceDay(m.day, { long: true }) : "Loading…"} actions={<RoleSwitcher roles={DEMO_ROLES} value={role} onChange={pick} />} />
        {m.error && <Notice tone="danger">Could not load the day: {m.error}</Notice>}
        {m.loading ? (
          <Notice>Loading…</Notice>
        ) : (
          <OpsMap points={points} route={opsRoute} mapboxToken={MAPBOX} sites={[...sites]} selectedId={selected ?? undefined} onSelect={(id) => setSelected(id.startsWith("tech-") ? null : id)} height={560} />
        )}
        {job && (
          <Panel as="section" aria-label="Selected job">
            <div className="flex flex-wrap items-center gap-3">
              <StatusPill status={job.status} label={job.statusLabel} />
              <span className="text-[17px] font-semibold">{job.client}</span>
              <span className="text-(--k-muted)">{[job.issue.kind === "possible" ? `Possible cause · ${job.issue.label}` : job.issue.label, job.city, job.slot].filter(Boolean).join(" · ")}</span>
            </div>
            {route && <p className="mt-3 text-[15px] text-(--k-muted)">{`${m.technicianName(job.id) ?? "Technician"} · ${route.distanceKm} km in a straight line from home base`}</p>}
          </Panel>
        )}
        <Notice>{`${m.jobs.length} jobs and ${m.technicians.length} technicians working today. Technician positions are their home base: the case data has no live location.`}</Notice>
      </Page>
    </FrostShell>
  );
}

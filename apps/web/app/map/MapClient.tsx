"use client";
/** /map — MapScreen (packages/ui/screens) on useMapData: today's job locations and the agency. */
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { EmptyState, IconMap, MapScreen, ScreenShell } from "@kaoly/ui";
import { DEMO_ROLES, isDemoRole, readStoredRole, storeRole, type DemoRole } from "../bureau/_lib/roles";
import { useMapData } from "../../lib/frost/map";

const MAPBOX = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
const HREFS = { console: "/bureau", cockpit: "/ceo", brain: "/labo", map: "/map", call: "/call" } as const;
const ROLES = DEMO_ROLES.map((r) => ({ id: r.id, label: r.label }));
const slotText = (s: string | null | undefined) => (s ? s.replace(/\s*-\s*/, " – ") : null);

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
  const sites = role === "ceo" ? (["paris", "lyon"] as const) : ([role === "bureau_lyon" ? "lyon" : "paris"] as const);

  return (
    <ScreenShell active="map" hrefs={HREFS} homeHref="/" user={{ id: role, name: DEMO_ROLES.find((x) => x.id === role)?.label ?? "Office" }} roles={ROLES} role={role} onRoleChange={pick}>
      {m.error ? (
        <EmptyState icon={<IconMap size={30} />} label={m.error} tone="peach" />
      ) : (
        <MapScreen
          jobs={m.jobs.map((j) => ({ ...j, slot: slotText(j.slot) }))}
          technicians={m.technicians}
          agencies={m.agencies}
          routes={m.routes.map((r) => {
            const j = m.jobs.find((x) => x.id === r.jobId);
            return { ...r, href: j ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([j.client, j.city].filter(Boolean).join(", "))}` : null };
          })}
          sites={[...sites]}
          selectedId={selected}
          onSelect={setSelected}
          onOpen={(id) => window.location.assign(`/bureau?role=${role}&intervention=${encodeURIComponent(id)}`)}
          mapboxToken={MAPBOX}
          loading={m.loading}
        />
      )}
    </ScreenShell>
  );
}

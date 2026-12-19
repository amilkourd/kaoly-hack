"use client";
/**
 * Map data layer. Technician positions are their HOME BASE (employes.lat/lng): the case has no live GPS,
 * so positionSource says so and nothing is invented. Jobs are today's interventions with a geocoded customer.
 */
import { useMemo } from "react";
import { toUiStatus, toUiStatusLabel, type InterventionStatus } from "@kaoly/ui";
import type { DemoRole } from "../../app/bureau/_lib/roles";
import { clientLabel, crowKm, techName, type QueueItem } from "../../app/bureau/_lib/data";
import { useQueue, usePredictions } from "../../app/bureau/_lib/useBureau";
import { issueOf, type Issue } from "./labels";

export type Site = "paris" | "lyon";
export type MapTechnician = { id: string; name: string; site: Site; lat: number; lng: number; positionSource: "home_base"; jobsToday: number };
export type MapJob = { id: string; client: string; city: string | null; site: Site; lat: number; lng: number; issue: Issue; status: InterventionStatus; statusLabel: string; slot: string | null; technicianId: string | null };
export type MapRoute = { jobId: string; technicianId: string; from: { lat: number; lng: number }; to: { lat: number; lng: number }; distanceKm: number; distanceKind: "straight_line_from_base"; etaMin: number | null };

export function useMapData(role: DemoRole) {
  const q = useQueue();
  const mine = (s: string) => role === "ceo" || s === (role === "bureau_lyon" ? "lyon" : "paris");
  const items = useMemo(() => {
    const m = new Map<string, QueueItem>();
    for (const i of [...q.incoming, ...q.planned]) if (mine(i.site)) m.set(i.id, i);
    return [...m.values()];
  }, [q.incoming, q.planned, role]); // eslint-disable-line react-hooks/exhaustive-deps
  const predictionFor = usePredictions(items);

  const jobs: MapJob[] = useMemo(
    () =>
      items
        .filter((i) => i.clients?.lat != null && i.clients?.lng != null)
        .map((i) => {
          const p = predictionFor(i);
          return {
            id: i.id,
            client: clientLabel(i),
            city: i.clients?.ville ?? null,
            site: (i.site === "lyon" ? "lyon" : "paris") as Site,
            lat: i.clients!.lat!,
            lng: i.clients!.lng!,
            issue: issueOf({ confirmedCode: i.code_panne, predicted: p && "label" in p ? p : null, machineType: i.equipements?.type, freeText: i.materiel_libre }),
            status: toUiStatus(i.statut, { valideeAt: i.validee_at, creePar: i.cree_par }),
            statusLabel: i.statut === "a_planifier" && !i.validee_at ? "To validate" : toUiStatusLabel(i.statut),
            slot: i.creneau ?? null,
            technicianId: i.technicien_id ?? null,
          };
        }),
    [items, predictionFor],
  );

  const technicians: MapTechnician[] = useMemo(
    () =>
      q.techs
        .filter((t) => mine(t.site) && t.lat != null && t.lng != null)
        .map((t) => {
          const tt = { lat: t.lat as number, lng: t.lng as number };
          return { id: t.id, name: t.name, site: t.site, lat: tt.lat, lng: tt.lng, positionSource: "home_base" as const, jobsToday: items.filter((i) => i.technicien_id === t.id).length };
        }),
    [q.techs, items], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const routes: MapRoute[] = useMemo(
    () =>
      items
        .filter((i) => i.technicien_id && i.employes?.lat != null && i.employes?.lng != null && i.clients?.lat != null && i.clients?.lng != null)
        .map((i) => {
          const from = { lat: i.employes!.lat!, lng: i.employes!.lng! };
          const to = { lat: i.clients!.lat!, lng: i.clients!.lng! };
          return { jobId: i.id, technicianId: i.technicien_id!, from, to, distanceKm: Math.round(crowKm(from, to) * 10) / 10, distanceKind: "straight_line_from_base" as const, etaMin: i.trajet_min ?? null };
        }),
    [items],
  );

  return {
    day: q.day,
    loading: q.loading,
    error: q.loadError,
    realtime: q.rt,
    technicians,
    jobs,
    routes,
    /** Technician name for a job (tooltips). */
    technicianName: (jobId: string) => {
      const i = items.find((x) => x.id === jobId);
      return i ? techName(i) ?? null : null;
    },
  };
}

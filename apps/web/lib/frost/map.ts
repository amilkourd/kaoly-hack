"use client";
/**
 * Map data layer. The case has no live GPS and every technician carries the coordinates of their AGENCY
 * (employes.lat/lng = Gennevilliers for Paris, Vénissieux for Lyon): positions are agencies, said as such. Jobs are today's interventions with a geocoded customer.
 */
import { useMemo } from "react";
import { toUiStatus, toUiStatusLabel, type InterventionStatus } from "@kaoly/ui";
import type { DemoRole } from "../../app/bureau/_lib/roles";
import { clientLabel, crowKm, techName, type QueueItem } from "../../app/bureau/_lib/data";
import { useQueue, usePredictions } from "../../app/bureau/_lib/useBureau";
import { issueOf, type Issue } from "./labels";

export type Site = "paris" | "lyon";
export type MapTechnician = { id: string; name: string; site: Site; lat: number; lng: number; positionSource: "agency"; jobsToday: number };
export type MapAgency = { site: Site; lat: number; lng: number; techniciansWorking: number };
export type MapJob = { id: string; client: string; city: string | null; site: Site; lat: number; lng: number; issue: Issue; status: InterventionStatus; statusLabel: string; slot: string | null; technicianId: string | null };
export type MapRoute = { jobId: string; technicianId: string; from: { lat: number; lng: number }; to: { lat: number; lng: number }; distanceKm: number; distanceKind: "straight_line_from_agency"; etaMin: number | null };

const FAMILY: Record<string, string> = { cooling: "Cooling", ice: "Ice", leak: "Leak", electrical: "Electrical", heating: "Heating", door: "Door", mechanical: "Mechanical", other: "Other" };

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
          return { id: t.id, name: t.name, site: t.site, lat: tt.lat, lng: tt.lng, positionSource: "agency" as const, jobsToday: items.filter((i) => i.technicien_id === t.id).length };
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
          return { jobId: i.id, technicianId: i.technicien_id!, from, to, distanceKm: Math.round(crowKm(from, to) * 10) / 10, distanceKind: "straight_line_from_agency" as const, etaMin: i.trajet_min ?? null };
        }),
    [items],
  );

  /** One point per agency (all technicians of a site share its coordinates). */
  const agencies: MapAgency[] = useMemo(() => {
    const m = new Map<string, MapAgency>();
    for (const t of technicians) {
      const k = `${t.site}:${t.lat}:${t.lng}`;
      const a = m.get(k) ?? { site: t.site, lat: t.lat, lng: t.lng, techniciansWorking: 0 };
      a.techniciansWorking++;
      m.set(k, a);
    }
    return [...m.values()];
  }, [technicians]);

  /** Today's jobs per fault family (icon key), most frequent first. */
  const families = useMemo(() => {
    const m = new Map<string, { icon: string; label: string; count: number }>();
    for (const j of jobs) {
      const k = j.issue.icon;
      const f = m.get(k) ?? { icon: k, label: FAMILY[k] ?? "Other", count: 0 };
      f.count++;
      m.set(k, f);
    }
    return [...m.values()].sort((a, b) => b.count - a.count);
  }, [jobs]);

  return {
    day: q.day,
    families,
    agencies,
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

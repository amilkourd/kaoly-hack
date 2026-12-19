"use client";
/**
 * Cockpit data layer: live queries on the cockpit views (docs/CLAIMS.md), nothing visual.
 * Margins are estimated direct margins, service work only, before overheads.
 */
import { useEffect, useMemo, useState } from "react";
import type { Database, Tables } from "@kaoly/shared";
import { db } from "../../app/bureau/_lib/supabase";
import { fault } from "./labels";

type View<T extends keyof Database["public"]["Views"]> = Database["public"]["Views"][T]["Row"];
export type Site = "paris" | "lyon";
const SITES: Site[] = ["paris", "lyon"];
const SITE_NAME: Record<Site, string> = { paris: "Paris", lyon: "Lyon" };

type Loaded<T> = { data: T | null; error: string | null };
const empty = <T,>(): Loaded<T> => ({ data: null, error: null });
async function load<T>(name: string, q: PromiseLike<{ data: unknown; error: { code?: string } | null }>): Promise<Loaded<T>> {
  const { data, error } = await q;
  if (error) return { data: null, error: `Query on ${name} failed (code ${error.code ?? "?"}).` };
  return { data: data as T, error: null };
}

/** Node labels of v_flux_argent are French data labels; shown in English, same meaning. */
const FLOW_LABELS: [RegExp, string][] = [
  [/^Marge directe \(avant frais généraux\)$/, "Estimated direct margin (before overheads)"],
  [/^Pièces \(achat\)$/, "Parts (purchase)"],
  [/^Main-d'œuvre terrain$/, "Field labour"],
  [/^Non facturé \(estimé\)$/, "Not invoiced (estimated)"],
  [/^Encaissé$/, "Collected"],
  [/^Pas encore échu$/, "Not yet due"],
  [/^Impayé échu \(au 01\/12\/2026\)$/, "Overdue unpaid (at 1 Dec 2026)"],
  [/^Installations et matériel (.+)$/, "Installations and equipment · $1"],
  [/^Interventions (.+)$/, "Service calls · $1"],
  [/^Contrats (.+)$/, "Maintenance contracts · $1"],
];
export const flowLabel = (s: string) => {
  for (const [re, out] of FLOW_LABELS) if (re.test(s)) return s.replace(re, out);
  return s;
};

/** A figure that may still be loading (undefined) or be absent from the base (null). Never 0 in place of missing. */
export type Figure = number | null | undefined;

export type SiteFigures = {
  site: Site;
  /** 0..1, estimated direct margin rate. */
  marginRate: Figure;
  /** Median days between visit and invoice. */
  daysToInvoice: Figure;
  /** Details */
  costPerFieldHour: Figure;
  jobsPerTechPerDay: Figure;
  utilisation: Figure;
  neverInvoicedShare: Figure;
  techniciansCounted: Figure;
};

export type MoneyFlow = {
  view: "facturation" | "couts";
  /** Node names by column, left to right. */
  columns: string[][];
  links: { source: string; target: string; value: number; estimated: boolean }[];
};

export function useCockpit() {
  const [kpi, setKpi] = useState<Loaded<View<"v_kpi_ceo">[]>>(empty());
  const [sites, setSites] = useState<Loaded<View<"v_marge_site">[]>>(empty());
  const [util, setUtil] = useState<Loaded<View<"v_utilisation_techniciens">[]>>(empty());
  const [delays, setDelays] = useState<Loaded<View<"v_delais">[]>>(empty());
  const [flow, setFlow] = useState<Loaded<View<"v_flux_argent">[]>>(empty());
  const [admin, setAdmin] = useState<Loaded<View<"v_admin_hours">[]>>(empty());
  const [techs, setTechs] = useState<Loaded<View<"v_marge_technicien">[]>>(empty());
  const [faults, setFaults] = useState<Loaded<View<"v_marge_panne">[]>>(empty());
  const [clients, setClients] = useState<Loaded<View<"v_marge_client">[]>>(empty());
  const [log, setLog] = useState<Loaded<Tables<"agent_actions">[]>>(empty());
  const [flowView, setFlowView] = useState<"facturation" | "couts">("facturation");

  useEffect(() => {
    const s = db();
    void load<View<"v_kpi_ceo">[]>("v_kpi_ceo", s.from("v_kpi_ceo").select("*")).then(setKpi);
    void load<View<"v_marge_site">[]>("v_marge_site", s.from("v_marge_site").select("*")).then(setSites);
    void load<View<"v_utilisation_techniciens">[]>("v_utilisation_techniciens", s.from("v_utilisation_techniciens").select("*")).then(setUtil);
    void load<View<"v_delais">[]>("v_delais", s.from("v_delais").select("*").is("type", null)).then(setDelays);
    void load<View<"v_flux_argent">[]>("v_flux_argent", s.from("v_flux_argent").select("*")).then(setFlow);
    void load<View<"v_admin_hours">[]>("v_admin_hours", s.from("v_admin_hours").select("*").order("ordre")).then(setAdmin);
    void load<View<"v_marge_technicien">[]>("v_marge_technicien", s.from("v_marge_technicien").select("*")).then(setTechs);
    void load<View<"v_marge_panne">[]>("v_marge_panne", s.from("v_marge_panne").select("*")).then(setFaults);
    void load<View<"v_marge_client">[]>("v_marge_client", s.from("v_marge_client").select("*").not("marge_directe", "is", null).order("marge_directe", { ascending: true }).limit(5)).then(setClients);
    void load<Tables<"agent_actions">[]>("agent_actions", s.from("agent_actions").select("*").eq("est_test", false).order("created_at", { ascending: false }).limit(40)).then(setLog);
    const ch = s
      .channel("cockpit-log")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "agent_actions" }, (p) => {
        const row = p.new as Tables<"agent_actions">;
        if (row.est_test) return;
        setLog((l) => ({ data: [row, ...(l.data ?? [])].slice(0, 40), error: l.error }));
      })
      .subscribe();
    return () => {
      void s.removeChannel(ch);
    };
  }, []);

  const ambiguous = useMemo(() => new Set((util.data ?? []).filter((r) => r.initiales_ambigues).map((r) => r.technicien_id)), [util.data]);

  /** Per site. Technicians with ambiguous initials (Lyon) are excluded from productivity figures (CLAIMS n°4). */
  const bySite: Record<Site, SiteFigures> = useMemo(() => {
    const out = {} as Record<Site, SiteFigures>;
    for (const site of SITES) {
      const m = sites.data ? sites.data.find((r) => r.site === site) ?? null : undefined;
      const d = delays.data ? delays.data.find((r) => r.site === site) ?? null : undefined;
      let perDay: Figure = util.data ? null : undefined;
      let rate: Figure = util.data ? null : undefined;
      let count: Figure = util.data ? null : undefined;
      if (util.data) {
        const rows = util.data.filter((r) => r.site === site && !r.initiales_ambigues && (r.jours_travailles ?? 0) > 0);
        const sum = (k: "heures_terrain" | "heures_capacite" | "nb_interventions" | "jours_travailles") => rows.reduce((a, r) => a + Number(r[k] ?? 0), 0);
        if (rows.length) {
          perDay = sum("jours_travailles") ? sum("nb_interventions") / sum("jours_travailles") : null;
          rate = sum("heures_capacite") ? sum("heures_terrain") / sum("heures_capacite") : null;
          count = rows.length;
        }
      }
      const pick = <T,>(row: T | null | undefined, f: (r: T) => number | null | undefined): Figure => (row === undefined ? undefined : row === null ? null : f(row) ?? null);
      out[site] = {
        site,
        marginRate: pick(m, (r) => r.taux_marge_directe),
        daysToInvoice: pick(d, (r) => r.delai_facturation_median_j),
        costPerFieldHour: pick(m, (r) => r.cout_horaire_complet),
        jobsPerTechPerDay: perDay,
        utilisation: rate,
        neverInvoicedShare: pick(d, (r) => r.part_non_facturee),
        techniciansCounted: count,
      };
    }
    return out;
  }, [sites.data, delays.data, util.data]);

  const moneyFlow: MoneyFlow | null = useMemo(() => {
    const rows = (flow.data ?? []).filter((r) => r.vue === flowView && r.source && r.cible && r.montant != null && r.montant > 0);
    if (rows.length === 0) return null;
    const level = new Map<string, number>();
    for (const r of rows) {
      const lv = Number(r.niveau ?? 1);
      const src = flowLabel(r.source!);
      const tgt = flowLabel(r.cible!);
      if (!level.has(src)) level.set(src, lv - 1);
      level.set(tgt, Math.max(level.get(tgt) ?? 0, lv));
    }
    const maxLv = Math.max(...level.values());
    return {
      view: flowView,
      columns: Array.from({ length: maxLv + 1 }, (_, k) => [...level.entries()].filter(([, l]) => l === k).map(([n]) => n)),
      links: rows.map((r) => ({ source: flowLabel(r.source!), target: flowLabel(r.cible!), value: Number(r.montant), estimated: !!r.estime })),
    };
  }, [flow.data, flowView]);

  const realised = (admin.data ?? []).filter((r) => r.section === "realised_since_go_live");
  const potential = (admin.data ?? []).filter((r) => r.section === "potential_from_2024_2026_call_logs");
  const net = realised.find((r) => r.indicateur === "net_hours_freed");
  const k = kpi.data?.[0];

  return {
    loading: !sites.data || !delays.data || !flow.data || !admin.data,
    errors: [kpi, sites, util, delays, flow, admin, techs, faults, clients, log].map((x) => x.error).filter(Boolean) as string[],
    /** Front: two figures per site. */
    sites: bySite,
    /** "Where the money goes": switch between invoicing and service costs. */
    moneyFlow,
    flowView,
    setFlowView,
    adminHours: {
      /** Realised since go-live (never mixed with the potential). */
      savedSinceGoLive: admin.data ? (net ? Number(net.heures ?? 0) : null) : undefined,
      potential: potential.filter((r) => r.heures_par_an != null).map((r) => ({ id: r.indicateur ?? "", label: r.libelle ?? r.indicateur ?? "", hoursPerYear: Number(r.heures_par_an) })),
    },
    /** Behind "Details". */
    details: {
      drafts: k ? { count: k.nb_factures_brouillon ?? 0, amountExclTax: k.factures_brouillon_ht ?? 0 } : kpi.data ? null : undefined,
      technicians: techs.data
        ? techs.data
            .filter((t) => !ambiguous.has(t.technicien_id))
            .map((t) => ({ id: t.technicien_id ?? "", name: t.nom ?? t.technicien_id ?? "", site: (t.site === "lyon" ? "lyon" : "paris") as Site, jobs: t.nb_interventions, fieldHours: t.heures_terrain, revenue: t.ca_ht, margin: t.marge_directe }))
        : undefined,
      faults: faults.data
        ? faults.data.map((r) => ({ site: (r.site === "lyon" ? "lyon" : "paris") as Site, ...(r.code_panne ? fault(r.code_panne)! : { icon: "other" as const, label: r.site === "lyon" ? "Not coded (Lyon)" : "Not coded" }), jobs: r.nb_interventions, revenue: r.ca_ht, margin: r.marge_directe, marginPerJob: r.marge_moyenne, firstTimeFix: r.taux_resolution }))
        : undefined,
      lowestMarginCustomers: clients.data ? clients.data.map((c) => ({ id: c.client_id ?? "", name: c.raison_sociale ?? "Customer", site: (c.site === "lyon" ? "lyon" : "paris") as Site, margin: c.marge_directe })) : undefined,
      agentLog: log.data ?? undefined,
    },
    /** "How this is computed": one sentence per figure, with the live numbers behind it. */
    methods: [
      "Period: December 2024 to November 2026, Paris and Lyon imported into one base. Every figure is a live query on that base.",
      `Margin: service revenue (service calls and maintenance contracts) minus technician labour and parts. Estimated direct margin, before overheads.${SITES.map((s) => { const m = sites.data?.find((r) => r.site === s); return m ? ` ${SITE_NAME[s]}: ${Math.round(Number(m.marge_directe ?? 0)).toLocaleString("en-GB")} € on ${Math.round(Number(m.ca_sav_ht ?? 0)).toLocaleString("en-GB")} €.` : ""; }).join("")}`,
      `Days to invoice: median days between the visit and its invoice.${SITES.map((s) => { const v = bySite[s].neverInvoicedShare; return typeof v === "number" ? ` ${SITE_NAME[s]}: ${(v * 100).toFixed(1)} % of billable visits never invoiced.` : ""; }).join("")}`,
      "Cost per field hour: loaded technician cost divided by hours on site.",
      `Jobs per technician per day: interventions divided by days worked on the planning.${SITES.map((s) => { const v = bySite[s].utilisation; return typeof v === "number" ? ` ${SITE_NAME[s]}: ${(v * 100).toFixed(1)} % of capacity used.` : ""; }).join("")} Lyon technicians with ambiguous initials are excluded: their job sheets cannot be attributed.`,
      "Where the money goes: Invoicing shows every invoice by site and type, then collected, not yet due or overdue; Not invoiced (estimated) is an estimate. Service costs splits service revenue into labour, parts and margin.",
      ...[...realised, ...potential].map((r) => `${r.libelle}: ${r.methode ?? ""}`),
      "Drafts awaiting validation are invoices prepared from field reports. They are never added to revenue until the office validates them.",
      "Fault names are inferred from customer reports; the case data has no official labels. Lyon job sheets carry no fault code: Not coded (Lyon).",
    ],
  };
}

/** Per site, for the cockpit tiles: technician utilisation, full hourly cost, jobs per worked day. Live views, ambiguous Lyon initials excluded. */
export type SiteOps = { site: Site; name: string; utilisation: number | null; hourCost: number | null; jobsPerDay: number | null };
export function useSiteOps() {
  const [util, setUtil] = useState<Loaded<View<"v_utilisation_techniciens">[]>>(empty());
  const [cost, setCost] = useState<Loaded<View<"v_cout_techniciens_site">[]>>(empty());
  useEffect(() => {
    const s = db();
    void load<View<"v_utilisation_techniciens">[]>("v_utilisation_techniciens", s.from("v_utilisation_techniciens").select("*")).then(setUtil);
    void load<View<"v_cout_techniciens_site">[]>("v_cout_techniciens_site", s.from("v_cout_techniciens_site").select("*")).then(setCost);
  }, []);
  const data = useMemo<SiteOps[] | null>(() => {
    if (!util.data && !cost.data) return null;
    return SITES.map((site) => {
      const rows = (util.data ?? []).filter((r) => r.site === site && !r.initiales_ambigues && (r.jours_travailles ?? 0) > 0);
      const sum = (k: "heures_terrain" | "heures_capacite" | "nb_interventions" | "jours_travailles") => rows.reduce((a, r) => a + Number(r[k] ?? 0), 0);
      const c = cost.data?.find((r) => r.site === site);
      return {
        site,
        name: SITE_NAME[site],
        utilisation: rows.length && sum("heures_capacite") ? sum("heures_terrain") / sum("heures_capacite") : null,
        hourCost: c?.cout_horaire_complet != null ? Number(c.cout_horaire_complet) : null,
        jobsPerDay: rows.length && sum("jours_travailles") ? sum("nb_interventions") / sum("jours_travailles") : null,
      };
    });
  }, [util.data, cost.data]);
  return { data, error: util.error ?? cost.error, loading: !data && !util.error && !cost.error };
}

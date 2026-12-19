"use client";
import { useEffect, useMemo, useState } from "react";
import { DenseTable, KpiTile, MoneyFlow, RoleSwitcher, type DenseColumn, type MoneyFlowLink } from "@kaoly/ui";
import type { Tables } from "@kaoly/shared";
import { db } from "../bureau/_lib/supabase";

type View<T extends string> = T extends keyof import("@kaoly/shared").Database["public"]["Views"] ? import("@kaoly/shared").Database["public"]["Views"][T]["Row"] : never;
type Site = "paris" | "lyon";
const SITES: Site[] = ["paris", "lyon"];
const SITE_NAME: Record<Site, string> = { paris: "Paris", lyon: "Lyon" };

const eur = (v: number | null | undefined) => (v == null ? "No data" : new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(v));
const eurNum = (v: number) => new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(v);
const pct = (v: number | null | undefined, d = 1) => (v == null ? "No data" : `${(v * 100).toFixed(d)} %`);
const n = (v: number | null | undefined, d = 0) => (v == null ? "No data" : v.toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d }));
const time = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Paris" });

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
const flowLabel = (s: string) => {
  for (const [re, out] of FLOW_LABELS) if (re.test(s)) return s.replace(re, out);
  return s;
};

type Loaded<T> = { data: T | null; error: string | null };
const empty = <T,>(): Loaded<T> => ({ data: null, error: null });

async function load<T>(name: string, q: PromiseLike<{ data: unknown; error: { code?: string } | null }>): Promise<Loaded<T>> {
  const { data, error } = await q;
  if (error) return { data: null, error: `Query on ${name} failed (code ${error.code ?? "?"}).` };
  return { data: data as T, error: null };
}

export function CeoCockpit() {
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
      .channel("ceo-journal")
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

  const bySite = <T extends { site: string | null }>(rows: T[] | null, site: Site) => rows?.find((r) => r.site === site) ?? null;

  // Claim 4: utilisation per site, technicians with ambiguous initials excluded.
  const utilBySite = useMemo(() => {
    const out: Partial<Record<Site, { rate: number | null; perDay: number | null; techs: number }>> = {};
    if (!util.data) return out;
    for (const site of SITES) {
      const rows = util.data.filter((r) => r.site === site && !r.initiales_ambigues && (r.jours_travailles ?? 0) > 0);
      if (rows.length === 0) continue;
      const sum = (k: "heures_terrain" | "heures_capacite" | "nb_interventions" | "jours_travailles") => rows.reduce((a, r) => a + Number(r[k] ?? 0), 0);
      out[site] = {
        rate: sum("heures_capacite") ? sum("heures_terrain") / sum("heures_capacite") : null,
        perDay: sum("jours_travailles") ? sum("nb_interventions") / sum("jours_travailles") : null,
        techs: rows.length,
      };
    }
    return out;
  }, [util.data]);

  const ambiguous = useMemo(() => new Set((util.data ?? []).filter((r) => r.initiales_ambigues).map((r) => r.technicien_id)), [util.data]);
  const utilById = useMemo(() => new Map((util.data ?? []).map((r) => [r.technicien_id, r])), [util.data]);

  const sankey = useMemo(() => {
    const rows = (flow.data ?? []).filter((r) => r.vue === flowView && r.source && r.cible && r.montant != null && r.montant > 0);
    if (rows.length === 0) return null;
    const links: MoneyFlowLink[] = rows.map((r) => ({ source: flowLabel(r.source!), target: flowLabel(r.cible!), value: Number(r.montant) }));
    const level = new Map<string, number>();
    for (const r of rows) {
      const lv = Number(r.niveau ?? 1);
      const src = flowLabel(r.source!);
      const tgt = flowLabel(r.cible!);
      if (!level.has(src)) level.set(src, lv - 1);
      level.set(tgt, Math.max(level.get(tgt) ?? 0, lv));
    }
    const maxLv = Math.max(...level.values());
    const columns = Array.from({ length: maxLv + 1 }, (_, k) => [...level.entries()].filter(([, l]) => l === k).map(([name]) => name));
    const estimated = rows.filter((r) => r.estime).map((r) => `${flowLabel(r.source!)} → ${flowLabel(r.cible!)}: ${eur(r.montant)}`);
    return { links, columns, estimated };
  }, [flow.data, flowView]);

  const k = kpi.data?.[0] ?? null;
  const realised = (admin.data ?? []).filter((r) => r.section === "realised_since_go_live");
  const potential = (admin.data ?? []).filter((r) => r.section === "potential_from_2024_2026_call_logs");

  const techRows = (techs.data ?? []).filter((t) => !ambiguous.has(t.technicien_id));
  const techCols: DenseColumn<View<"v_marge_technicien">>[] = [
    { key: "nom", header: "Technician", value: (r) => r.nom ?? r.technicien_id ?? "" },
    { key: "site", header: "Site", value: (r) => SITE_NAME[(r.site as Site) ?? "paris"] ?? r.site ?? "" },
    { key: "n", header: "Interventions", value: (r) => r.nb_interventions ?? 0, render: (r) => n(r.nb_interventions), align: "right" },
    { key: "h", header: "Field hours", value: (r) => r.heures_terrain ?? 0, render: (r) => n(r.heures_terrain), align: "right" },
    { key: "ca", header: "Service revenue", value: (r) => r.ca_ht ?? 0, render: (r) => eur(r.ca_ht), align: "right" },
    { key: "m", header: "Est. direct margin", value: (r) => r.marge_directe ?? 0, render: (r) => eur(r.marge_directe), align: "right" },
    { key: "u", header: "Utilisation", value: (r) => utilById.get(r.technicien_id)?.taux_utilisation ?? -1, render: (r) => pct(utilById.get(r.technicien_id)?.taux_utilisation), align: "right" },
    { key: "d", header: "Interventions / day", value: (r) => utilById.get(r.technicien_id)?.interventions_par_jour ?? -1, render: (r) => n(utilById.get(r.technicien_id)?.interventions_par_jour, 2), align: "right" },
  ];
  const faultCols: DenseColumn<View<"v_marge_panne">>[] = [
    { key: "site", header: "Site", value: (r) => SITE_NAME[(r.site as Site) ?? "paris"] ?? r.site ?? "" },
    { key: "code", header: "Fault code", value: (r) => r.code_panne ?? (r.site === "lyon" ? "Not coded (Lyon)" : "Not coded") },
    { key: "n", header: "Interventions", value: (r) => r.nb_interventions ?? 0, render: (r) => n(r.nb_interventions), align: "right" },
    { key: "ca", header: "Revenue", value: (r) => r.ca_ht ?? 0, render: (r) => eur(r.ca_ht), align: "right" },
    { key: "m", header: "Est. direct margin", value: (r) => r.marge_directe ?? 0, render: (r) => eur(r.marge_directe), align: "right" },
    { key: "mm", header: "Per intervention", value: (r) => r.marge_moyenne ?? 0, render: (r) => eur(r.marge_moyenne), align: "right" },
    { key: "res", header: "Resolved first time", value: (r) => r.taux_resolution ?? -1, render: (r) => pct(r.taux_resolution), align: "right" },
  ];
  const logCols: DenseColumn<Tables<"agent_actions">>[] = [
    { key: "t", header: "Time", value: (r) => r.created_at, render: (r) => time(r.created_at), width: "120px" },
    { key: "agent", header: "Agent", value: (r) => r.agent },
    { key: "action", header: "Action", value: (r) => r.action },
    { key: "obj", header: "Object", value: (r) => [r.objet_type, r.objet_id].filter(Boolean).join(" ") },
    { key: "ok", header: "Result", value: (r) => (r.ok ? "ok" : "failed") },
  ];

  return (
    <main className="flex flex-col gap-6 p-4">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <div className="flex flex-col">
          <h1>CEO cockpit</h1>
          <p>Live queries on the unified Paris + Lyon base (Dec 2024 – Nov 2026). Margins cover service work only: estimated direct margin, before overheads.</p>
        </div>
        <a href="/" className="ml-auto underline-offset-4 hover:underline">Home</a>
      </header>

      <section aria-label="Admin hours freed" className="flex flex-col gap-3">
        <h2>Admin hours freed</h2>
        {admin.error ? <p role="alert">{admin.error}</p> : !admin.data ? <p>Loading…</p> : admin.data.length === 0 ? <p>No data</p> : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="flex flex-col gap-2">
              <h3>Realised since go-live</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {realised.map((r) => (
                  <KpiTile key={r.indicateur} label={r.libelle ?? r.indicateur ?? ""} value={r.heures != null ? n(r.heures, 1) : n(r.nombre)} unit={r.heures != null ? "h" : undefined} period={r.methode ?? undefined} />
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <h3>Potential (not saved yet)</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {potential.map((r) => (
                  <KpiTile
                    key={r.indicateur}
                    label={r.libelle ?? r.indicateur ?? ""}
                    value={r.heures_par_an != null ? n(r.heures_par_an) : n(r.nombre)}
                    unit={r.heures_par_an != null ? "h / year" : undefined}
                    period={[r.nombre != null && r.heures_par_an != null ? `${n(r.nombre)} calls` : null, r.methode].filter(Boolean).join(" · ")}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      <section aria-label="Paris vs Lyon" className="flex flex-col gap-3">
        <h2>Paris vs Lyon</h2>
        {(sites.error || util.error || delays.error) && <p role="alert">{[sites.error, util.error, delays.error].filter(Boolean).join(" ")}</p>}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {SITES.map((site) => {
            const m = bySite(sites.data, site);
            const u = utilBySite[site];
            const d = bySite(delays.data, site);
            return (
              <div key={site} className="flex flex-col gap-3">
                <h3>{SITE_NAME[site]}</h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <KpiTile label="Service revenue (excl. tax)" value={m ? eur(m.ca_sav_ht) : "No data"} period="Service calls + contracts" />
                  <KpiTile label="Estimated direct margin, service only (before overheads)" value={m ? pct(m.taux_marge_directe) : "No data"} period={m ? eur(m.marge_directe) : undefined} />
                  <KpiTile label="Cost of one technician field hour" value={m ? n(m.cout_horaire_complet, 2) : "No data"} unit={m ? "€" : undefined} period={m ? `${n(m.nb_techniciens)} service technicians · ${n(m.heures_terrain)} field hours` : undefined} />
                  <KpiTile label="Interventions per day worked" value={u ? n(u.perDay, 2) : "No data"} period={u ? `Utilisation ${pct(u.rate)} · ${u.techs} technicians${site === "lyon" ? " · ambiguous initials excluded" : ""}` : undefined} />
                  <KpiTile label="Days from visit to invoice (median)" value={d ? n(d.delai_facturation_median_j) : "No data"} unit={d ? "days" : undefined} period={d ? `90th percentile ${n(d.delai_facturation_p90_j)} days` : undefined} />
                  <KpiTile label="Billable visits never invoiced" value={d ? pct(d.part_non_facturee) : "No data"} period={(() => {
                    const est = (flow.data ?? []).find((r) => r.vue === "facturation" && r.source === SITE_NAME[site] && r.cible === "Non facturé (estimé)");
                    return est ? `Not invoiced (estimated): ${eur(est.montant)}` : undefined;
                  })()} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-label="Where the money goes" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2>Where the money goes</h2>
          <RoleSwitcher
            roles={[
              { id: "facturation", label: "Invoicing" },
              { id: "couts", label: "Service costs" },
            ]}
            value={flowView}
            onChange={(v) => setFlowView(v === "couts" ? "couts" : "facturation")}
          />
        </div>
        <p>
          {flowView === "facturation"
            ? "All invoices by site and type, then collected / not yet due / overdue. Not invoiced (estimated) is an estimate of billable visits with no invoice."
            : "Service revenue only, split into field labour, parts and estimated direct margin (before overheads)."}
        </p>
        {flow.error ? <p role="alert">{flow.error}</p> : !flow.data ? <p>Loading…</p> : !sankey ? <p>No data</p> : (
          <>
            <MoneyFlow columns={sankey.columns} links={sankey.links} formatValue={(v) => `€${eurNum(v)}`} height={380} />
            {sankey.estimated.length > 0 && <p>{`Estimated flows: ${sankey.estimated.join(" · ")}.`}</p>}
          </>
        )}
      </section>

      <section aria-label="Group totals" className="flex flex-col gap-3">
        <h2>Group totals</h2>
        {kpi.error ? <p role="alert">{kpi.error}</p> : !kpi.data ? <p>Loading…</p> : !k ? <p>No data</p> : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <KpiTile label="Total invoiced (excl. tax)" value={eur(k.ca_total_ht)} period="All invoices, both sites" />
            <KpiTile label="Estimated direct margin, service only (before overheads)" value={eur(k.marge_directe)} period={`On ${eur(k.ca_sav_ht)} of service revenue`} />
            <KpiTile label="Requests created by agents" value={n(k.interventions_creees_par_agents)} period="Since go-live" />
            <KpiTile label="Office validations" value={n(k.validations_bureau)} period={`${n(k.secondes_validation)} s spent validating`} />
          </div>
        )}
      </section>

      <section aria-label="Technicians" className="flex flex-col gap-2">
        <h2>Technicians</h2>
        <p>Service work only. Lyon technicians with ambiguous initials are excluded: their job sheets cannot be attributed.</p>
        {techs.error ? <p role="alert">{techs.error}</p> : !techs.data ? <p>Loading…</p> : techRows.length === 0 ? <p>No data</p> : (
          <DenseTable columns={techCols} rows={techRows} rowKey={(r) => r.technicien_id ?? r.nom ?? ""} filterPlaceholder="Filter technicians…" />
        )}
      </section>

      <section aria-label="Fault codes" className="flex flex-col gap-2">
        <h2>Margin by fault code</h2>
        <p>Lyon job sheets carry no fault code: they appear as Not coded (Lyon).</p>
        {faults.error ? <p role="alert">{faults.error}</p> : !faults.data ? <p>Loading…</p> : faults.data.length === 0 ? <p>No data</p> : (
          <DenseTable columns={faultCols} rows={faults.data} rowKey={(r) => `${r.site}-${r.code_panne}`} filterPlaceholder="Filter codes…" />
        )}
      </section>

      <section aria-label="Biggest losses" className="flex flex-col gap-2">
        <h2>Five customers with the lowest estimated direct margin</h2>
        {clients.error ? <p role="alert">{clients.error}</p> : !clients.data ? <p>Loading…</p> : clients.data.length === 0 ? <p>No data</p> : (
          <ol className="flex flex-col gap-1">
            {clients.data.map((c) => (
              <li key={c.client_id}>{`${c.raison_sociale ?? c.client_id} · ${SITE_NAME[(c.site as Site) ?? "paris"] ?? c.site} · ${eur(c.marge_directe)} on ${eur(c.ca_total_ht)} invoiced · ${n(c.nb_interventions)} interventions${c.nb_revisites ? ` · ${n(c.nb_revisites)} return visits` : ""}${c.impaye_ht ? ` · ${eur(c.impaye_ht)} unpaid` : ""}`}</li>
            ))}
          </ol>
        )}
      </section>

      <section aria-label="Agent log" className="flex flex-col gap-2">
        <h2>Agent log</h2>
        <p>Every action taken by Kelvin, the office console and the field app, live.</p>
        {log.error ? <p role="alert">{log.error}</p> : !log.data ? <p>Loading…</p> : log.data.length === 0 ? <p>No agent action yet.</p> : (
          <DenseTable columns={logCols} rows={log.data} rowKey={(r) => r.id} filterPlaceholder="Filter the log…" />
        )}
      </section>
    </main>
  );
}

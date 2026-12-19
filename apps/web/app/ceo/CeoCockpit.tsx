"use client";
import { useEffect, useMemo, useState } from "react";
import { BigNumber, DenseTable, GlassPanel, IconClock, IconCockpit, IconTrend, MoneyFlow, Notice, Page, PageGrid, PageHeader, SectionHeader, SegmentedControl, SiteBadge, Stack, type DenseColumn, type MoneyFlowLink } from "@kaoly/ui";
import type { Tables } from "@kaoly/shared";
import { db } from "../bureau/_lib/supabase";
import { faultName } from "../bureau/_lib/faults";
import { AskBrain } from "../bureau/_components/AskBrain";
import { FrostShell } from "../bureau/_components/FrostShell";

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
    { key: "code", header: "Fault", value: (r) => (r.code_panne ? faultName(r.code_panne) : r.site === "lyon" ? "Not coded (Lyon)" : "Not coded") },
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

  const net = realised.find((r) => r.indicateur === "net_hours_freed") ?? null;
  const potentialHours = potential.filter((r) => r.heures_par_an != null);

  const loadingOr = (loaded: unknown) => (loaded ? "No data" : "…");
  const summary = "cursor-pointer list-none text-[16px] font-medium text-(--k-text) underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden";
  const h3 = "text-[16px] font-medium text-(--k-text)";

  return (
    <FrostShell active="ceo">
      <Page>
        <PageHeader title="CEO cockpit" subtitle="Service work only · estimated direct margin, before overheads" />

        <GlassPanel>
          <AskBrain role="ceo" suggestions={["Pourquoi la marge de Lyon est plus basse ?", "Où perd-on le plus d'argent ?"]} />
        </GlassPanel>

        {(sites.error || delays.error) && <Notice tone="danger">{[sites.error, delays.error].filter(Boolean).join(" ")}</Notice>}
        <PageGrid columns="2">
          {SITES.map((site) => {
            const m = bySite(sites.data, site);
            const d = bySite(delays.data, site);
            return (
              <GlassPanel key={site} radius="xl">
                <SiteBadge site={site} />
                <div className="mt-6 grid grid-cols-2 gap-6">
                  <BigNumber size="lg" label="Margin" value={m?.taux_marge_directe != null ? (m.taux_marge_directe * 100).toFixed(0) : loadingOr(sites.data)} unit={m?.taux_marge_directe != null ? "%" : undefined} />
                  <BigNumber size="lg" label="Days to invoice" value={d?.delai_facturation_median_j != null ? n(d.delai_facturation_median_j) : loadingOr(delays.data)} unit={d?.delai_facturation_median_j != null ? "days" : undefined} />
                </div>
              </GlassPanel>
            );
          })}
        </PageGrid>

        <Stack>
          <SectionHeader
            icon={<IconTrend size={17} />}
            title="Where the money goes"
            aside={
              <SegmentedControl
                aria-label="Money flow view"
                size="sm"
                items={[{ id: "facturation", label: "Invoicing" }, { id: "couts", label: "Service costs" }]}
                value={flowView}
                onChange={(v) => setFlowView(v === "couts" ? "couts" : "facturation")}
              />
            }
          />
          <GlassPanel radius="xl">
            {flow.error ? <Notice tone="danger">{flow.error}</Notice> : !flow.data ? <Notice>Loading…</Notice> : !sankey ? <Notice>No data</Notice> : (
              <MoneyFlow columns={sankey.columns} links={sankey.links} formatValue={(v) => `€${eurNum(v)}`} height={440} />
            )}
          </GlassPanel>
        </Stack>

        <Stack>
          <SectionHeader icon={<IconClock size={17} />} title="Admin hours" />
          {admin.error ? <Notice tone="danger">{admin.error}</Notice> : !admin.data ? <Notice>Loading…</Notice> : admin.data.length === 0 ? <Notice>No data</Notice> : (
            <PageGrid columns="sidebar" className="xl:grid-cols-[minmax(260px,1fr)_3fr]!">
              <GlassPanel>
                <BigNumber label="Saved since go-live" value={net ? n(net.heures, 0) : "No data"} unit={net ? "h" : undefined} />
              </GlassPanel>
              <GlassPanel>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  {potentialHours.map((r) => (
                    <BigNumber key={r.indicateur} size="sm" label={r.libelle ?? r.indicateur ?? ""} value={n(r.heures_par_an)} unit="h / year" />
                  ))}
                </div>
                <p className="mt-4 text-[15px] text-(--k-muted)">Potential, not saved yet</p>
              </GlassPanel>
            </PageGrid>
          )}
        </Stack>

        <details className="group">
          <summary className={summary}>Details</summary>
          <div className="mt-6 flex flex-col gap-8">
            <Stack>
              <SectionHeader icon={<IconCockpit size={17} />} title="Field productivity" />
              {util.error && <Notice tone="danger">{util.error}</Notice>}
              <PageGrid columns="2">
                {SITES.map((site) => {
                  const m = bySite(sites.data, site);
                  const u = utilBySite[site];
                  return (
                    <GlassPanel key={site}>
                      <SiteBadge site={site} />
                      <div className="mt-5 grid grid-cols-2 gap-6">
                        <BigNumber size="sm" label="Cost per field hour" value={m?.cout_horaire_complet != null ? m.cout_horaire_complet.toFixed(0) : loadingOr(sites.data)} unit={m?.cout_horaire_complet != null ? "€" : undefined} />
                        <BigNumber size="sm" label="Jobs per technician per day" value={u?.perDay != null ? u.perDay.toFixed(1) : loadingOr(util.data)} />
                      </div>
                    </GlassPanel>
                  );
                })}
              </PageGrid>
            </Stack>
            <Stack>
              <h3 className={h3}>Drafts awaiting validation</h3>
              {kpi.error ? <Notice tone="danger">{kpi.error}</Notice> : !kpi.data ? <Notice>Loading…</Notice> : !k ? <Notice>No data</Notice> : (
                <GlassPanel className="grid grid-cols-2 gap-6 md:max-w-xl">
                  <BigNumber size="sm" label="Draft invoices" value={n(k.nb_factures_brouillon)} />
                  <BigNumber size="sm" label="Draft amount" value={eur(k.factures_brouillon_ht)} />
                </GlassPanel>
              )}
            </Stack>
            <Stack>
              <h3 className={h3}>Technicians</h3>
              {techs.error ? <Notice tone="danger">{techs.error}</Notice> : !techs.data ? <Notice>Loading…</Notice> : techRows.length === 0 ? <Notice>No data</Notice> : (
                <DenseTable columns={techCols} rows={techRows} rowKey={(r) => r.technicien_id ?? r.nom ?? ""} filterPlaceholder="Filter technicians…" />
              )}
            </Stack>
            <Stack>
              <h3 className={h3}>Margin by fault</h3>
              {faults.error ? <Notice tone="danger">{faults.error}</Notice> : !faults.data ? <Notice>Loading…</Notice> : faults.data.length === 0 ? <Notice>No data</Notice> : (
                <DenseTable columns={faultCols} rows={faults.data} rowKey={(r) => `${r.site}-${r.code_panne}`} filterPlaceholder="Filter faults…" />
              )}
            </Stack>
            <Stack>
              <h3 className={h3}>Five lowest-margin customers</h3>
              {clients.error ? <Notice tone="danger">{clients.error}</Notice> : !clients.data ? <Notice>Loading…</Notice> : clients.data.length === 0 ? <Notice>No data</Notice> : (
                <ol className="flex flex-col gap-1 text-[15px]">
                  {clients.data.map((c) => (
                    <li key={c.client_id}>{`${c.raison_sociale ?? "Customer"} (${SITE_NAME[(c.site as Site) ?? "paris"] ?? c.site}): ${eur(c.marge_directe)}`}</li>
                  ))}
                </ol>
              )}
            </Stack>
            <Stack>
              <h3 className={h3}>Agent log (live)</h3>
              {log.error ? <Notice tone="danger">{log.error}</Notice> : !log.data ? <Notice>Loading…</Notice> : log.data.length === 0 ? <Notice>No agent action yet.</Notice> : (
                <DenseTable columns={logCols} rows={log.data} rowKey={(r) => r.id} filterPlaceholder="Filter the log…" />
              )}
            </Stack>
          </div>
        </details>

        <details>
          <summary className={summary}>How this is computed</summary>
          <ul className="mt-4 flex max-w-4xl flex-col gap-2 text-[15px] text-(--k-muted)">
            <li>Period: December 2024 to November 2026, Paris and Lyon imported into one base. Every figure is a live query on that base.</li>
            <li>Margin: service revenue (service calls and maintenance contracts) minus technician labour and parts. Estimated direct margin, before overheads.{SITES.map((s) => { const m = bySite(sites.data, s); return m ? ` ${SITE_NAME[s]}: ${eur(m.marge_directe)} on ${eur(m.ca_sav_ht)}.` : ""; }).join("")}</li>
            <li>Days to invoice: median days between the visit and its invoice.{SITES.map((s) => { const d = bySite(delays.data, s); return d ? ` ${SITE_NAME[s]}: ${pct(d.part_non_facturee)} of billable visits never invoiced.` : ""; }).join("")}</li>
            <li>Cost per field hour: loaded technician cost divided by hours on site.{SITES.map((s) => { const m = bySite(sites.data, s); return m ? ` ${SITE_NAME[s]}: ${n(m.nb_techniciens)} technicians, ${n(m.heures_terrain)} field hours.` : ""; }).join("")}</li>
            <li>Jobs per technician per day: interventions divided by days worked on the planning.{SITES.map((s) => { const u = utilBySite[s]; return u ? ` ${SITE_NAME[s]}: ${u.techs} technicians, ${pct(u.rate)} of capacity used.` : ""; }).join("")} Lyon technicians with ambiguous initials are excluded: their job sheets cannot be attributed.</li>
            <li>Where the money goes: Invoicing shows every invoice by site and type, then collected, not yet due or overdue.{sankey?.estimated.length ? ` Not invoiced (estimated): ${sankey.estimated.join(", ")}.` : ""} Service costs splits service revenue into labour, parts and margin.</li>
            {[...realised, ...potential].map((r) => (
              <li key={r.indicateur}>{`${r.libelle}: ${r.methode ?? ""}`}</li>
            ))}
            <li>Drafts awaiting validation are invoices prepared from field reports. They are never added to revenue until the office validates them.</li>
            <li>Fault names are inferred from customer reports; the case data has no official labels. Lyon job sheets carry no fault code: Not coded (Lyon).</li>
          </ul>
        </details>
      </Page>
    </FrostShell>
  );
}

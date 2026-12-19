"use client";
import { useEffect, useMemo, useState } from "react";
import { BigNumber, CockpitScreen, DenseTable, GlassPanel, IconCockpit, Notice, PageGrid, ScreenShell, SectionHeader, SegmentedControl, SiteBadge, Stack, type CockpitFlow, type CockpitSite, type DenseColumn, type MoneyFlowLink, type MoneyFlowTone } from "@kaoly/ui";
import type { Tables } from "@kaoly/shared";
import { db } from "../bureau/_lib/supabase";
import { DEMO_ROLES, isDemoRole, storeRole } from "../bureau/_lib/roles";
import { faultName } from "../bureau/_lib/faults";
import { useAsk } from "../bureau/_components/AskBrain";

const HREFS = { console: "/bureau", cockpit: "/ceo", brain: "/labo", map: "/map", call: "/call" } as const;

type View<T extends string> = T extends keyof import("@kaoly/shared").Database["public"]["Views"] ? import("@kaoly/shared").Database["public"]["Views"][T]["Row"] : never;
type Site = "paris" | "lyon";
const SITES: Site[] = ["paris", "lyon"];
const SITE_NAME: Record<Site, string> = { paris: "Paris", lyon: "Lyon" };

const eur = (v: number | null | undefined) => (v == null ? "No data" : new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(v));
const eurNum = (v: number) => new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(v);
const pct = (v: number | null | undefined, d = 1) => (v == null ? "No data" : `${(v * 100).toFixed(d)} %`);
const n = (v: number | null | undefined, d = 0) => (v == null ? "No data" : v.toLocaleString("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d }));
const time = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Europe/Paris" });

/** v_flux_argent nodes (French data labels) → one or two English words. Middle nodes ("Interventions Paris"…) fold into their site. */
const OUTCOME: [RegExp, string][] = [
  [/^Encaissé$/, "Collected"],
  [/^Pas encore échu$/, "Not yet due"],
  [/^Impayé échu/, "Overdue"],
  [/^Non facturé/, "Not invoiced"],
  [/^Marge directe/, "Margin (est.)"],
  [/^Main-d'œuvre/, "Labour"],
  [/^Pièces/, "Parts"],
];
const outcome = (s: string) => OUTCOME.find(([re]) => re.test(s))?.[1] ?? null;
const siteOfNode = (s: string) => (/\bLyon$/.test(s) ? "Lyon" : /\bParis$/.test(s) ? "Paris" : null);
const FLOW_TONES: Record<string, MoneyFlowTone> = { Collected: "green", "Not yet due": "blue", Overdue: "peach", "Not invoiced": "peach", "Margin (est.)": "green", Labour: "blue", Parts: "grey", Paris: "grey", Lyon: "grey" };
const money = (v: number) => (v >= 1e6 ? `€${(v / 1e6).toFixed(v < 1e7 ? 2 : 1)}M` : v >= 1e3 ? `€${Math.round(v / 1e3)}k` : `€${Math.round(v)}`);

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

  /** Two columns: site → outcome. Each middle row is attributed to its site, then summed. */
  const sankey = useMemo(() => {
    const rows = (flow.data ?? []).filter((r) => r.vue === flowView && r.source && r.cible && r.montant != null && r.montant > 0);
    const sum = new Map<string, { source: string; target: string; value: number; estimated: boolean }>();
    for (const r of rows) {
      const target = outcome(r.cible!);
      const source = siteOfNode(r.source!) ?? (r.source === "Paris" || r.source === "Lyon" ? r.source : null);
      if (!target || !source) continue;
      const key = `${source}→${target}`;
      const cur = sum.get(key) ?? { source, target, value: 0, estimated: !!r.estime };
      cur.value += Number(r.montant);
      sum.set(key, cur);
    }
    const links: MoneyFlowLink[] = [...sum.values()];
    if (links.length === 0) return null;
    const order = OUTCOME.map(([, o]) => o);
    const columns = [["Paris", "Lyon"].filter((x) => links.some((l) => l.source === x)), order.filter((o) => links.some((l) => l.target === o))];
    const estimated = links.filter((l) => l.estimated).map((l) => `${l.source} → ${l.target}: ${eur(l.value)}`);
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
  const brain = useAsk({ role: "ceo" });
  const potentialHours = potential.filter((r) => r.heures_par_an != null);
  /** Office time Kelvin can take over: status calls and intake calls (unanswered-call hours are callers' waiting time, not office time). */
  const officePotential = potentialHours.filter((r) => r.indicateur === "status_calls" || r.indicateur === "intake_calls");

  const loadingOr = (loaded: unknown) => (loaded ? "No data" : "…");
  const summary = "cursor-pointer list-none text-[16px] font-medium text-(--k-text) underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden";
  const h3 = "text-[16px] font-medium text-(--k-text)";

  const siteCards: CockpitSite[] = SITES.map((site) => {
    const m = bySite(sites.data, site);
    const d = bySite(delays.data, site);
    return {
      id: site,
      name: SITE_NAME[site],
      href: `/bureau?role=bureau_${site}`,
      metrics:
        sites.data || delays.data
          ? [
              { label: "Margin (est.)", value: m?.taux_marge_directe != null ? (m.taux_marge_directe * 100).toFixed(0) : null, unit: "%", hint: "Estimated direct margin, before overheads. Service work only." },
              { label: "Days to invoice", value: d?.delai_facturation_median_j != null ? n(d.delai_facturation_median_j) : null, hint: "Median days between the visit and its invoice." },
            ]
          : undefined,
    };
  });
  const flowProp: CockpitFlow | null = sankey
    ? { columns: sankey.columns, links: sankey.links, formatValue: money, tones: FLOW_TONES, alerts: flowView === "facturation" ? ["Overdue"] : undefined }
    : null;

  return (
    <ScreenShell active="cockpit" hrefs={HREFS} homeHref="/" user={{ id: "ceo", name: "CEO" }} roles={DEMO_ROLES.map((r) => ({ id: r.id, label: r.label }))} role="ceo" onRoleChange={(id) => { if (isDemoRole(id) && id !== "ceo") { storeRole(id); window.location.assign(`/bureau?role=${id}`); } }}>
      <CockpitScreen
        sites={siteCards}
        flow={flowProp}
        flowTitle={flowView === "couts" ? "Where service revenue goes" : "Where the money goes"}
        highlight={officePotential.length ? { title: "Admin hours", value: n(officePotential.reduce((t, r) => t + Number(r.heures_par_an), 0)), unit: "h", caption: "a year, potential", hint: officePotential.map((r) => `${r.libelle}: ${n(r.heures_par_an)} h a year`).join("\n") } : null}
        ask={{
          value: brain.value,
          onChange: brain.setValue,
          onSubmit: (q) => void brain.ask(q),
          status: brain.status,
          answer: brain.answer,
          sources: brain.sources,
          error: brain.error,
          suggestions: ["Pourquoi la marge de Lyon est plus basse ?"],
          onClose: brain.reset,
        }}
      >
        {[sites.error, delays.error, flow.error, admin.error].some(Boolean) && <Notice tone="danger">{[sites.error, delays.error, flow.error, admin.error].filter(Boolean).join(" ")}</Notice>}
        <details className="group">
          <summary className={summary}>Details</summary>
          <div className="mt-6 flex flex-col gap-8">
            <SegmentedControl
              aria-label="Money flow view"
              size="sm"
              items={[{ id: "facturation", label: "Invoicing" }, { id: "couts", label: "Service costs" }]}
              value={flowView}
              onChange={(v) => setFlowView(v === "couts" ? "couts" : "facturation")}
            />
            {potentialHours.length > 0 && (
              <Stack>
                <h3 className={h3}>Admin hours, potential</h3>
                <GlassPanel className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  {potentialHours.map((r) => (
                    <BigNumber key={r.indicateur} size="sm" label={r.libelle ?? r.indicateur ?? ""} value={n(r.heures_par_an)} unit="h / year" />
                  ))}
                </GlassPanel>
              </Stack>
            )}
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
            <Stack>
              <h3 className={h3}>How this is computed</h3>
              <ul className="flex max-w-4xl flex-col gap-2 text-[15px] text-(--k-muted)">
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
            </Stack>
          </div>
        </details>

      </CockpitScreen>
    </ScreenShell>
  );
}

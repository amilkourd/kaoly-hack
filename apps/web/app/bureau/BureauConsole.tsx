"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@heroui/react";
import {
  DenseTable,
  InterventionRow,
  InterventionTimeline,
  KpiTile,
  MediaCard,
  OpsMap,
  PlanningGrid,
  RoleSwitcher,
  SiteBadge,
  StatusPill,
  TranscriptView,
  ValidationBar,
  toUiStatus,
  type DenseColumn,
  type OpsMapPoint,
  type OpsMapRoute,
  type PlanningBlock,
  type TimelineStep,
  type TranscriptItem,
} from "@kaoly/ui";
import { CRENEAUX, type CreneauPropose, type Proposition } from "@kaoly/shared";
import { DEMO_ROLES, canWrite, isDemoRole, readStoredRole, storeRole, type DemoRole } from "./_lib/roles";
import {
  fetchOne,
  acceptProposition,
  assignTech,
  clientLabel,
  crowKm,
  equipmentLabel,
  hhmm,
  logValidation,
  parseTranscript,
  proposeSlots,
  techName,
  type Detail,
  type QueueItem,
  type Slot,
} from "./_lib/data";
import { useDetail, usePredictions, useQueue, type Prediction } from "./_lib/useBureau";
import { faultName } from "./_lib/faults";
import { ApprovalQueues } from "./ApprovalQueues";
import { AskBrain } from "./_components/AskBrain";

const MAPBOX = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
type Site = "paris" | "lyon";
const siteOf = (s: string): Site => (s === "lyon" ? "lyon" : "paris");
const uiStatus = (i: QueueItem) => toUiStatus(i.statut, { valideeAt: i.validee_at, creePar: i.cree_par });

const ACTION_LABELS: Record<string, string> = {
  find_client: "Customer found",
  create_intervention: "Request created",
  propose_slot: "Slots proposed",
  assign_tech: "Technician assigned",
  log_validation: "Office decision",
  write_report: "Report written",
  add_media: "Media added",
};

function formatDay(day: string) {
  const d = new Date(`${day}T12:00:00Z`);
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export function BureauConsole() {
  const params = useSearchParams();
  const [role, setRole] = useState<DemoRole>("bureau_paris");
  useEffect(() => {
    const q = params.get("role");
    const r = isDemoRole(q) ? q : readStoredRole();
    if (r) setRole(r);
  }, [params]);
  const pickRole = (id: string) => {
    if (!isDemoRole(id)) return;
    setRole(id);
    storeRole(id);
    const u = new URL(window.location.href);
    u.searchParams.set("role", id);
    window.history.replaceState(null, "", u);
  };

  const { day, incoming, planned, techs, loading, loadError, rt, liveIds } = useQueue();
  const [extraForPred, setExtraForPred] = useState<QueueItem[]>([]);
  const predItems = useMemo(() => [...incoming, ...extraForPred], [incoming, extraForPred]);
  const predictionFor = usePredictions(predItems);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  // ?intervention=… (a Brain source): open that record even if it is not in today's queue.
  const [extra, setExtra] = useState<QueueItem | null>(null);
  const wanted = params.get("intervention");
  useEffect(() => {
    if (!wanted) return;
    let off = false;
    setSelectedId(wanted);
    fetchOne(wanted).then((row) => { if (!off) { setExtra(row); setExtraForPred(row ? [row] : []); } }).catch(() => { if (!off) setExtra(null); });
    return () => { off = true; };
  }, [wanted]);
  const all = useMemo(() => {
    const m = new Map<string, QueueItem>();
    for (const i of [...incoming, ...planned]) m.set(i.id, i);
    if (extra && !m.has(extra.id)) m.set(extra.id, extra);
    return m;
  }, [incoming, planned, extra]);
  useEffect(() => {
    if (selectedId && (all.has(selectedId) || selectedId === wanted)) return;
    const first = incoming[0] ?? planned[0];
    if (first) setSelectedId(first.id);
  }, [all, incoming, planned, selectedId]);
  const cur = selectedId ? all.get(selectedId) ?? null : null;
  const { detail, error: detailError } = useDetail(cur?.id ?? null);

  const toValidate = incoming.filter((i) => i.statut === "a_planifier" && !i.validee_at).length;

  return (
    <main className="flex flex-col gap-4 p-4">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <div className="flex flex-col">
          <h1>Office console</h1>
          <p>{day ? `${formatDay(day)} · demo day` : "Loading the demo day…"}</p>
        </div>
        <p role="status">
          {rt.state === "live" && `Live · last update ${rt.lastUpdate ? hhmm(rt.lastUpdate.toISOString()) : "—"}`}
          {rt.state === "connecting" && "Connecting to live updates…"}
          {rt.state === "lost" && `Live connection lost · last update ${rt.lastUpdate ? hhmm(rt.lastUpdate.toISOString()) : "—"} · decisions are disabled`}
        </p>
        <div className="ml-auto flex items-center gap-4">
          <a href="/" className="underline-offset-4 hover:underline">Home</a>
          <RoleSwitcher roles={DEMO_ROLES} value={role} onChange={pickRole} />
        </div>
      </header>

      <AskBrain
        role={role}
        site={role === "bureau_lyon" ? "lyon" : role === "bureau_paris" ? "paris" : undefined}
        interventionId={cur?.id}
        equipementId={cur?.equipement_id}
        clientId={cur?.client_id}
        contextLabel={cur ? clientLabel(cur) : null}
        suggestions={cur?.equipement_id ? [/froid|groupe|chambre|vitrine|armoire/i.test(cur.equipements?.type ?? "") ? "Dernière intervention sur ce groupe froid ?" : "Dernière intervention sur cette machine ?", "Quelles pannes reviennent chez ce client ?"] : ["Quelles pannes reviennent le plus cette semaine ?"]}
      />

      {loadError && <p role="alert">Could not load the queue: {loadError}</p>}

      <section aria-label="Today" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiTile label="To validate" value={loading ? "…" : String(toValidate)} />
        <KpiTile label="From Kelvin" value={loading ? "…" : String(incoming.length)} />
        <KpiTile label="Planned today" value={loading ? "…" : String(planned.length)} />
        <KpiTile label="In progress" value={loading ? "…" : String(planned.filter((i) => i.statut === "en_cours").length)} />
      </section>

      <ApprovalQueues role={role} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(420px,1.15fr)_minmax(360px,1fr)_minmax(360px,1fr)]">
        <Queue
          loading={loading}
          day={day}
          incoming={incoming}
          planned={planned}
          selectedId={selectedId}
          onSelect={setSelectedId}
          liveIds={liveIds}
          predictionFor={predictionFor}
        />
        {cur ? (
          <DetailPanel key={cur.id} item={cur} role={role} prediction={predictionFor(cur)} realtimeLost={rt.state === "lost"} detail={detail} error={detailError} />
        ) : (
          <section aria-label="Request">{loading ? <p>Loading…</p> : <p>Select a request in the queue.</p>}</section>
        )}
        <MapAndConversation items={[...incoming, ...planned]} cur={cur} detail={detail} onSelect={(id) => all.has(id) && setSelectedId(id)} />
      </div>

      {day && <Planning day={day} planned={planned} techs={techs} role={role} realtimeLost={rt.state === "lost"} />}
      <p>Fault names are inferred from customer reports (the case data has no official labels). The diagnostic model learned from Île-de-France; Lyon has no fault codes yet.</p>
    </main>
  );
}

// ───────── queue ─────────

function Queue(p: {
  loading: boolean;
  day: string | null;
  incoming: QueueItem[];
  planned: QueueItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  liveIds: Set<string>;
  predictionFor: (i: QueueItem) => Prediction | null;
}) {
  const columns: DenseColumn<QueueItem>[] = [
    { key: "slot", header: "Slot", value: (i) => i.creneau ?? "", width: "92px" },
    { key: "site", header: "Site", value: (i) => i.site, render: (i) => <SiteBadge site={siteOf(i.site)} compact />, width: "56px" },
    { key: "client", header: "Customer", value: (i) => clientLabel(i) },
    { key: "type", header: "Type", value: (i) => i.type ?? "" },
    { key: "tech", header: "Technician", value: (i) => techName(i) ?? "" },
    { key: "status", header: "Status", value: (i) => i.statut, render: (i) => <StatusPill status={uiStatus(i)} /> },
  ];
  return (
    <section aria-label="Queue" className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-col gap-2">
        <h2>Incoming requests</h2>
        {p.loading ? (
          <p>Loading…</p>
        ) : p.incoming.length === 0 ? (
          <p>No request waiting. Kelvin answers the calls; new requests appear here live.</p>
        ) : (
          <div className="flex flex-col">
            {p.incoming.map((i) => {
              const pr = p.predictionFor(i);
              const ok = pr && "label" in pr ? pr : null;
              return (
                <InterventionRow
                  key={i.id}
                  client={clientLabel(i)}
                  site={siteOf(i.site)}
                  equipment={equipmentLabel(i)}
                  predictedFault={ok ? `Possible cause · ${faultName(ok.label)}` : i.symptome ? "Possible cause · asking the model" : "No customer report"}
                  confidence={ok?.confidence ?? 0}
                  status={uiStatus(i)}
                  live={p.liveIds.has(i.id)}
                  time={hhmm(i.date_demande ?? i.created_at)}
                  technician={techName(i)}
                  selected={i.id === p.selectedId}
                  onSelect={() => p.onSelect(i.id)}
                />
              );
            })}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <h2>Planned on the demo day{p.day ? ` · ${p.day}` : ""}</h2>
        {p.loading ? (
          <p>Loading…</p>
        ) : p.planned.length === 0 ? (
          <p>Nothing planned on this day.</p>
        ) : (
          <DenseTable columns={columns} rows={p.planned} rowKey={(i) => i.id} onRowActivate={(i) => p.onSelect(i.id)} filterPlaceholder="Filter customer, technician, type…" />
        )}
      </div>
    </section>
  );
}

// ───────── detail ─────────

function timelineFor(i: QueueItem, pred: Prediction | null, d: Detail | null): TimelineStep[] {
  const steps: Omit<TimelineStep, "state">[] = [];
  const done: boolean[] = [];
  const imported = i.cree_par === "import";
  steps.push({
    label: imported ? "Imported from the case files" : "Request received",
    detail: imported ? i.source_file ?? undefined : [i.canal, i.cree_par].filter(Boolean).join(" · "),
    at: imported ? undefined : hhmm(i.date_demande ?? i.created_at),
  });
  done.push(true);
  if (i.symptome) {
    const ok = pred && "label" in pred ? pred : null;
    steps.push({ label: "Possible cause", detail: ok ? `${faultName(ok.label)} · ${Math.round(ok.confidence * 100)} %` : undefined });
    done.push(!!ok);
  }
  steps.push({ label: "Validated by the office", detail: i.validee_par ?? undefined, at: hhmm(i.validee_at) });
  done.push(!!i.validee_at || (imported && i.statut !== "a_planifier"));
  steps.push({
    label: "Technician assigned",
    detail: i.technicien_id ? [techName(i), i.date_prevue, i.creneau].filter(Boolean).join(" · ") : undefined,
  });
  done.push(!!i.technicien_id && !!i.date_prevue);
  const rep = d?.reports[0];
  steps.push({ label: "Confirmed on site", detail: rep?.panne_constatee ?? undefined, at: hhmm(rep?.created_at) });
  done.push(!!rep);
  const firstTodo = done.indexOf(false);
  return steps.map((s, k) => ({ ...s, state: done[k] ? "done" : k === firstTodo ? "current" : "todo" }));
}

function DetailPanel({ item: i, role, prediction, realtimeLost, detail, error }: { item: QueueItem; role: DemoRole; prediction: Prediction | null; realtimeLost: boolean; detail: Detail | null; error: string | null }) {
  const openedAt = useRef(Date.now());
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);

  const writable = canWrite(role, i.site);
  const closed = i.statut === "annulee" || i.statut === "terminee";
  const decided = !!i.validee_at;
  const ok = prediction && "label" in prediction ? prediction : null;
  const rep = detail?.reports[0];

  const decide = async (decision: "valide" | "rejete") => {
    setBusy(true);
    setActionError(null);
    try {
      const seconds = (Date.now() - openedAt.current) / 1000;
      const v = await logValidation({
        id: i.id,
        decision,
        seconds,
        role,
        before: { statut: i.statut, panne_predite: ok?.label ?? null, confiance: ok?.confidence ?? null, prediction_source: ok?.source ?? null },
      });
      setFeedback(`${decision === "valide" ? "Validated" : "Rejected"} · saved in validations at ${hhmm(v.created_at)} · ${Math.round(seconds)} s to decide`);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const suggest = async () => {
    setBusy(true);
    setActionError(null);
    try {
      setSlots(await proposeSlots(i.id));
    } catch (e) {
      setActionError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const assign = async (s: Slot) => {
    setBusy(true);
    setActionError(null);
    try {
      await assignTech(i.id, s, role);
      setFeedback(`Assigned to ${s.technicien_nom} · ${s.date} · ${s.creneau}`);
      setSlots(null);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const proposal = (i.proposition && typeof i.proposition === "object" && !Array.isArray(i.proposition) ? (i.proposition as unknown as Proposition) : null);

  const accept = async (alt?: CreneauPropose) => {
    setBusy(true);
    setActionError(null);
    try {
      const seconds = (Date.now() - openedAt.current) / 1000;
      await acceptProposition({ id: i.id, role, seconds, change: alt ? { technicien_id: alt.technicien_id, date: alt.date, creneau: alt.creneau } : undefined });
      const s = alt ?? proposal;
      setFeedback(`${alt ? "Accepted with a change" : "Accepted"} · ${s?.technicien_nom} · ${s?.date} · ${s?.creneau} · saved in validations · ${Math.round(seconds)} s to decide`);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const lastValidation = detail?.validations[0];
  const siteName = i.site === "lyon" ? "Lyon" : "Paris";

  return (
    <section aria-label="Request" className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col">
          <h2>{clientLabel(i)}</h2>
          <p>{[i.clients?.adresse, i.clients?.code_postal, i.clients?.ville].filter(Boolean).join(" ")}</p>
          <p title={i.id}>{[equipmentLabel(i), i.type].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="flex items-center gap-2">
          <SiteBadge site={siteOf(i.site)} />
          <StatusPill status={uiStatus(i)} />
        </div>
      </div>

      <dl className="flex flex-col gap-3">
        <div>
          <dt>Customer report</dt>
          <dd>{i.symptome ?? "No customer report on file for this visit."}</dd>
        </div>
        {i.symptome && (
          <div>
            <dt>{ok ? `Possible cause · ${faultName(ok.label)} · ${Math.round(ok.confidence * 100)} %` : "Possible cause"}</dt>
            <dd>
              {ok
                ? ok.source === "stored" ? "Suggested by the diagnostic model when Kelvin took the request." : "Suggested by the diagnostic model just now."
                : prediction && "error" in prediction
                  ? "Diagnostic model unavailable."
                  : "Asking the diagnostic model…"}
            </dd>
          </div>
        )}
        <div>
          <dt>{rep ? `Confirmed on site · ${rep.code_panne ? faultName(rep.code_panne) : "report filed"}` : i.code_panne ? `Confirmed on site · ${faultName(i.code_panne)}` : "Confirmed on site"}</dt>
          <dd>{rep ? [rep.panne_constatee, hhmm(rep.created_at)].filter(Boolean).join(" · ") : i.compte_rendu ?? (i.code_panne ? "From the case files." : "No technician report yet.")}</dd>
        </div>
        {i.notes_dispatch && (
          <div>
            <dt>Dispatch note</dt>
            <dd>{i.notes_dispatch}</dd>
          </div>
        )}
      </dl>


      <InterventionTimeline steps={timelineFor(i, prediction, detail)} />
      {error && <p role="alert">Could not load the request history: {error}</p>}

      {closed ? (
        <p>This request is {i.statut === "annulee" ? "cancelled" : "closed"}.</p>
      ) : decided ? (
        <p>
          Validated by {i.validee_par ?? "the office"} at {hhmm(i.validee_at)}
          {lastValidation ? ` · decision recorded (${lastValidation.decision}, ${lastValidation.duree_sec ?? "?"} s)` : ""}.
        </p>
      ) : !writable ? (
        <p>Read only: this is a {siteName} request. Switch to the {siteName} office role to decide.</p>
      ) : proposal ? (
        <div className="flex flex-col gap-2">
          <h3>{`Slot proposed by ${proposal.propose_par}`}</h3>
          <p>{`${proposal.technicien_nom} · ${proposal.date} · ${proposal.creneau}${proposal.distance_km != null ? ` · ${proposal.distance_km} km` : ""}`}</p>
          <ValidationBar shortcuts model={null} isDisabled={busy || realtimeLost} onValidate={() => void accept()} onReject={() => void decide("rejete")} />
          <div className="flex flex-wrap items-center gap-2">
            <span>{`Same technician, other time:`}</span>
            {CRENEAUX.filter((c) => c !== proposal.creneau).map((c) => (
              <Button key={c} size="sm" isDisabled={busy || realtimeLost} onPress={() => void accept({ ...proposal, creneau: c })}>
                {c}
              </Button>
            ))}
          </div>
          {proposal.alternatives?.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3>Or another technician</h3>
              {proposal.alternatives.map((a) => (
                <Button key={`${a.technicien_id}-${a.date}-${a.creneau}`} isDisabled={busy || realtimeLost} onPress={() => void accept(a)}>
                  {`${a.technicien_nom} · ${a.date} · ${a.creneau}${a.distance_km != null ? ` · ${a.distance_km} km` : ""}`}
                </Button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <ValidationBar shortcuts model={null} isDisabled={busy || realtimeLost} onValidate={() => void decide("valide")} onReject={() => void decide("rejete")} />
      )}

      {writable && !closed && !i.technicien_id && !(proposal && !decided) && (
        <div className="flex flex-col gap-2">
          {slots === null ? (
            <Button isDisabled={busy || realtimeLost} onPress={() => void suggest()}>Suggest a technician</Button>
          ) : slots.length === 0 ? (
            <p>No free technician found in the next 3 days.</p>
          ) : (
            <div className="flex flex-col gap-2">
              <h3>Suggested slots (nearest available technician)</h3>
              {slots.map((s) => (
                <Button key={`${s.technicien_id}-${s.date}-${s.creneau}`} isDisabled={busy || realtimeLost} onPress={() => void assign(s)}>
                  {`Assign ${s.technicien_nom} · ${s.date} · ${s.creneau} · ${s.distance_km} km`}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}

      {feedback && <p role="status">{feedback}</p>}
      {actionError && <p role="alert">Not saved: {actionError}</p>}
    </section>
  );
}

// ───────── field media context → chips ─────────

type Chip = { kind: "intervention" | "machine" | "historique" | "appel" | "heure" | "lieu" | "meteo" | "autre"; label: string; value: string };
function mediaChips(ctx: Record<string, unknown>): Chip[] {
  const o = (v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
  const str = (...xs: unknown[]) => xs.filter((x) => typeof x === "string" && x).join(" · ");
  const chips: Chip[] = [];
  const m = o(ctx.machine);
  if (m) chips.push({ kind: "machine", label: "Equipment", value: str(m.type, m.marque, m.modele, m.date_mise_en_service ? `since ${String(m.date_mise_en_service).slice(0, 4)}` : null) });
  if (Array.isArray(ctx.historique)) chips.push({ kind: "historique", label: "History", value: `${ctx.historique.length} previous visit${ctx.historique.length === 1 ? "" : "s"}` });
  const c = o(ctx.client);
  if (c) chips.push({ kind: "lieu", label: "Place", value: str(c.nom, c.ville) });
  const a = o(ctx.appel);
  chips.push({ kind: "appel", label: "Call", value: a ? str(a.resume, a.symptome) || "linked" : "no call linked" });
  if (typeof ctx.captured_at === "string") chips.push({ kind: "heure", label: "Filmed", value: hhmm(ctx.captured_at) ?? ctx.captured_at });
  return chips.filter((x) => x.value);
}

// ───────── map + conversation ─────────

function MapAndConversation({ items, cur, detail, onSelect }: { items: QueueItem[]; cur: QueueItem | null; detail: Detail | null; onSelect: (id: string) => void }) {

  const points: OpsMapPoint[] = useMemo(() => {
    const pts: OpsMapPoint[] = [];
    for (const i of items) {
      if (i.clients?.lat == null || i.clients?.lng == null) continue;
      pts.push({ id: i.id, kind: "intervention", site: siteOf(i.site), lat: i.clients.lat, lng: i.clients.lng, label: `${clientLabel(i)} · ${i.creneau ?? "unplanned"}`, status: uiStatus(i) });
    }
    if (cur?.employes?.lat != null && cur.employes.lng != null) {
      pts.push({ id: `tech-${cur.technicien_id}`, kind: "technicien", site: siteOf(cur.site), lat: cur.employes.lat, lng: cur.employes.lng, label: `${techName(cur)} · home base` });
    }
    return pts;
  }, [items, cur]);

  const route: OpsMapRoute | undefined = useMemo(() => {
    if (!cur || cur.clients?.lat == null || cur.clients?.lng == null || cur.employes?.lat == null || cur.employes?.lng == null) return undefined;
    const from = { lat: cur.employes.lat, lng: cur.employes.lng };
    const to = { lat: cur.clients.lat, lng: cur.clients.lng };
    return {
      site: siteOf(cur.site),
      path: [[from.lng, from.lat], [to.lng, to.lat]],
      eta: cur.trajet_min ? { value: String(cur.trajet_min), unit: "min", label: "planned travel" } : { value: crowKm(from, to).toFixed(1), unit: "km", label: "straight line from base" },
    };
  }, [cur]);

  const transcript: TranscriptItem[] = useMemo(() => {
    if (!detail) return [];
    const out: TranscriptItem[] = [];
    for (const c of detail.calls) {
      if (c.transcript) for (const m of parseTranscript(c.transcript)) out.push({ kind: "message", channel: "appel", from: m.from, text: m.text });
    }
    for (const m of detail.messages) {
      if (m.texte) out.push({ kind: "message", channel: "whatsapp", from: m.direction === "entrant" || m.direction === "in" || m.direction === "inbound" ? "client" : "agent", text: m.texte, at: hhmm(m.created_at) });
    }
    for (const a of detail.actions) {
      const dec = a.action === "log_validation" && a.input && typeof a.input === "object" && !Array.isArray(a.input) ? String((a.input as Record<string, unknown>).decision ?? "") : "";
      out.push({ kind: "action", label: ACTION_LABELS[a.action] ?? a.action, detail: [a.agent, dec].filter(Boolean).join(" · "), at: hhmm(a.created_at) });
    }
    return out;
  }, [detail]);

  return (
    <section aria-label="Map and conversation" className="flex min-w-0 flex-col gap-4">
      <OpsMap points={points} route={route} mapboxToken={MAPBOX} selectedId={cur?.id} onSelect={onSelect} height={220} />
      <div className="flex flex-col gap-2">
        <h2>Conversation and agent actions</h2>
        {!cur ? null : !detail ? (
          <p>Loading…</p>
        ) : transcript.length === 0 ? (
          <p>No call, message or agent action linked to this request.</p>
        ) : (
          <TranscriptView items={transcript} />
        )}
      </div>
      {detail && detail.medias.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2>Field media</h2>
          {detail.medias.map((m) => {
            const ctx = (m.contexte && typeof m.contexte === "object" && !Array.isArray(m.contexte) ? m.contexte : {}) as Record<string, unknown>;
            const url = process.env.NEXT_PUBLIC_SUPABASE_URL ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${m.storage_bucket}/${m.storage_path}` : undefined;
            return (
              <MediaCard
                key={m.id}
                title={m.type === "video" ? "Technician video" : `Field ${m.type}`}
                subtitle={hhmm(m.created_at)}
                videoSrc={m.type === "video" ? url : undefined}
                poster={m.type === "photo" ? url : undefined}
                chips={mediaChips(ctx)}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}

// ───────── planning ─────────

function Planning({ day, planned, techs, role, realtimeLost }: { day: string; planned: QueueItem[]; techs: { id: string; name: string; site: Site }[]; role: DemoRole; realtimeLost: boolean }) {
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const sites: Site[] = role === "ceo" ? ["paris", "lyon"] : [role === "bureau_lyon" ? "lyon" : "paris"];
  const rows = techs.filter((t) => sites.includes(t.site));
  const ids = new Set(rows.map((t) => t.id));
  const blocks: PlanningBlock[] = planned
    .filter((i) => i.technicien_id && ids.has(i.technicien_id) && i.creneau && CRENEAUX.includes(i.creneau as (typeof CRENEAUX)[number]))
    .map((i) => ({ id: i.id, technicianId: i.technicien_id!, start: CRENEAUX.indexOf(i.creneau as (typeof CRENEAUX)[number]), span: 1, label: clientLabel(i), status: uiStatus(i) }));

  const move = async (blockId: string, technicianId: string, start: number) => {
    setError(null);
    setNote(null);
    const it = planned.find((x) => x.id === blockId);
    const tech = rows.find((t) => t.id === technicianId);
    if (!it || !tech) return;
    if (!canWrite(role, it.site)) return setError(`Read only: ${it.site === "lyon" ? "Lyon" : "Paris"} request.`);
    if (tech.site !== it.site) return setError("A technician can only take requests from their own site.");
    try {
      await assignTech(it.id, { technicien_id: technicianId, date: day, creneau: CRENEAUX[start] }, role);
      setNote(`${clientLabel(it)} moved to ${tech.name} · ${CRENEAUX[start]}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <section aria-label="Planning" className="flex flex-col gap-2">
      <h2>Technician planning · {day}</h2>
      {rows.length === 0 ? (
        <p>No technician scheduled on this day.</p>
      ) : (
        <PlanningGrid technicians={rows} slots={[...CRENEAUX]} blocks={blocks} onMove={realtimeLost ? undefined : (b, t, s) => void move(b, t, s)} />
      )}
      {note && <p role="status">{note}</p>}
      {error && <p role="alert">Not moved: {error}</p>}
    </section>
  );
}

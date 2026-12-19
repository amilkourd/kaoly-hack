"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@heroui/react";
import {
  AskAnswer,
  AskField,
  DiagnosisStages,
  IconClose,
  Panel,
  RouteCard,
  GlassPanel,
  IconChat,
  IconConsole,
  IconJob,
  IconTeam,
  InterventionRow,
  InterventionTimeline,
  KpiTile,
  MediaCard,
  Notice,
  OpsMap,
  Page,
  PageGrid,
  PageHeader,
  PlanningGrid,
  RoleSwitcher,
  RowList,
  SectionHeader,
  SiteBadge,
  Stack,
  StatusPill,
  TranscriptView,
  ValidationBar,
  toUiStatus,
  toUiStatusLabel,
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
  niceDay,
  parseTranscript,
  proposeSlots,
  techName,
  type Detail,
  type QueueItem,
  type Slot,
} from "./_lib/data";
import { useDetail, usePredictions, useQueue, type Prediction } from "./_lib/useBureau";
import { faultName, machineName } from "./_lib/faults";
import { ApprovalQueues } from "./ApprovalQueues";
import { useAsk, useBrainCoverage } from "./_components/AskBrain";
import { FrostShell } from "./_components/FrostShell";

const MAPBOX = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
const TODAY_VISIBLE = 8;
type Site = "paris" | "lyon";
const siteOf = (s: string): Site => (s === "lyon" ? "lyon" : "paris");
const uiStatus = (i: QueueItem) => toUiStatus(i.statut, { valideeAt: i.validee_at, creePar: i.cree_par });
const statusLabel = (i: QueueItem) => (i.statut === "a_planifier" && !i.validee_at ? "To validate" : toUiStatusLabel(i.statut));
const okPred = (p: Prediction | null) => (p && "label" in p ? p : null);
/** "Wed 2 Dec · 08:00-10:00" */
const when = (date?: string | null, slot?: string | null) => [niceDay(date), slot].filter(Boolean).join(" · ");

const ACTION_LABELS: Record<string, string> = {
  find_client: "Customer found",
  create_intervention: "Request created",
  propose_slot: "Slots proposed",
  assign_tech: "Technician assigned",
  accept_proposition: "Proposal accepted",
  log_validation: "Office decision",
  write_report: "Report written",
  add_media: "Media added",
};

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

  const q = useQueue();
  const { day, techs, loading, loadError, rt, liveIds } = q;
  // Each office sees its own site; the CEO sees both.
  const mine = (i: QueueItem) => role === "ceo" || i.site === (role === "bureau_lyon" ? "lyon" : "paris");
  const incoming = useMemo(() => q.incoming.filter(mine), [q.incoming, role]); // eslint-disable-line react-hooks/exhaustive-deps
  const planned = useMemo(() => q.planned.filter(mine), [q.planned, role]); // eslint-disable-line react-hooks/exhaustive-deps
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
    setSelectedId(first ? first.id : null);
  }, [all, incoming, planned, selectedId, wanted]);
  const cur = selectedId ? all.get(selectedId) ?? null : null;
  const { detail, error: detailError } = useDetail(cur?.id ?? null);
  const last = rt.lastUpdate ? hhmm(rt.lastUpdate.toISOString()) : null;
  const brain = useAsk({
    role,
    site: role === "bureau_lyon" ? "lyon" : role === "bureau_paris" ? "paris" : undefined,
    interventionId: cur?.id,
    equipementId: cur?.equipement_id,
    clientId: cur?.client_id,
  });
  const coverage = useBrainCoverage();
  const suggestions = cur?.equipement_id
    ? [/froid|groupe|chambre|vitrine|armoire/i.test(cur.equipements?.type ?? "") ? "Dernière intervention sur ce groupe froid ?" : "Dernière intervention sur cette machine ?", "Quelles pannes reviennent chez ce client ?"]
    : ["Quelles pannes reviennent le plus cette semaine ?"];
  const open = (id: string) => {
    setSelectedId(id);
    brain.reset();
  };
  const asking = brain.status !== "idle";

  return (
    <FrostShell active="bureau">
      <div className="grid h-full min-h-[640px] grid-cols-1 gap-x-4 gap-y-3 py-6 pr-6 pl-6 xl:grid-cols-[minmax(340px,400px)_minmax(0,1fr)] xl:grid-rows-[62px_minmax(0,1fr)] xl:pl-0">
        <AskField value={brain.value} onChange={brain.setValue} onSubmit={(q) => void brain.ask(q)} loading={brain.status === "loading"} placeholder={cur ? `Ask the Brain about ${clientLabel(cur)}` : "Ask the Brain"} />
        <div className="flex min-w-0 items-center gap-4">
          <h1 className="sr-only">Office console</h1>
          <span className="truncate text-[15px] text-(--k-muted)" role="status">
            {[day ? niceDay(day, { long: true }) : "Loading…", rt.state === "live" ? `Live${last ? ` · ${last}` : ""}` : rt.state === "connecting" ? "Connecting…" : "Live connection lost · decisions are disabled"].join(" · ")}
          </span>
          <span className="flex-1" />
          <RoleSwitcher roles={DEMO_ROLES} value={role} onChange={pickRole} />
        </div>

        <Queue loading={loading} loadError={loadError} incoming={incoming} planned={planned} selectedId={asking ? null : selectedId} onSelect={open} liveIds={liveIds} predictionFor={predictionFor} />

        {asking ? (
          <Panel as="section" aria-label="Answer" className="flex min-h-0 flex-col gap-7 overflow-y-auto p-9!">
            <div className="flex items-center gap-3">
              <span className="truncate text-[17px] text-(--k-muted)">{brain.asked}</span>
              <button type="button" aria-label={cur ? `Back to ${clientLabel(cur)}` : "Close the answer"} title={cur ? `Back to ${clientLabel(cur)}` : "Close the answer"} onClick={brain.reset} className="ml-auto flex size-[44px] shrink-0 items-center justify-center rounded-full border border-(--k-border) outline-none hover:bg-(--k-surface) focus-visible:ring-2 focus-visible:ring-(--k-text)/40">
                <IconClose size={20} />
              </button>
            </div>
            <AskAnswer status={brain.status} answer={brain.answer} sources={brain.sources} error={brain.error} coverage={coverage} />
          </Panel>
        ) : cur ? (
          <DetailPanel key={cur.id} item={cur} role={role} prediction={predictionFor(cur)} realtimeLost={rt.state === "lost"} detail={detail} error={detailError} suggestions={suggestions} onAsk={(q) => void brain.ask(q)} />
        ) : (
          <Panel as="section" aria-label="Request" className="p-9!">
            <Notice>{loading ? "Loading…" : "Select a request in the list."}</Notice>
          </Panel>
        )}
      </div>

      <div className="flex flex-col gap-7 pr-6 pb-14 pl-6 xl:pl-0">
        <ApprovalQueues role={role} />
        {day && <Planning day={day} planned={planned} techs={techs} role={role} realtimeLost={rt.state === "lost"} />}
        <Notice>Fault names are inferred from customer reports (the case data has no official labels). The diagnostic model learned from Île-de-France; Lyon has no fault codes yet.</Notice>
      </div>
    </FrostShell>
  );
}

// ───────── queue ─────────

type RowCtx = { selectedId: string | null; onSelect: (id: string) => void; liveIds: Set<string>; predictionFor: (i: QueueItem) => Prediction | null };

/** Bold title of a card: the fault in words when known (confirmed, else possible), otherwise the machine in English. */
function cardTitle(i: QueueItem, pred: Prediction | null): string {
  if (i.code_panne) return faultName(i.code_panne);
  const ok = okPred(pred);
  if (ok) return `Possible cause · ${faultName(ok.label)}`;
  return machineName(i.equipements?.type) ?? i.materiel_libre ?? (i.type ? i.type : "Request");
}

function routeOf(i: QueueItem): OpsMapRoute | undefined {
  if (i.clients?.lat == null || i.clients?.lng == null || i.employes?.lat == null || i.employes?.lng == null) return undefined;
  const from = { lat: i.employes.lat, lng: i.employes.lng };
  const to = { lat: i.clients.lat, lng: i.clients.lng };
  return {
    site: siteOf(i.site),
    path: [[from.lng, from.lat], [to.lng, to.lat]],
    eta: i.trajet_min ? { value: String(i.trajet_min), unit: "min", label: "planned travel" } : { value: crowKm(from, to).toFixed(1), unit: "km", label: "straight line from base" },
  };
}

function Card({ i, p, time }: { i: QueueItem; p: RowCtx; time?: string }) {
  const pred = p.predictionFor(i);
  const ok = okPred(pred);
  const steps = timelineFor(i, null);
  const reached = steps.filter((s) => s.state === "done").length;
  // Technician on the way: only when the record says so, with its real figures.
  const r = i.statut === "en_cours" ? routeOf(i) : undefined;
  const from = r ? { lat: i.employes!.lat!, lng: i.employes!.lng! } : null;
  return (
    <InterventionRow
      client={clientLabel(i)}
      site={siteOf(i.site)}
      equipment={[i.equipements?.marque, i.equipements?.modele].filter(Boolean).join(" ") || undefined}
      predictedFault={cardTitle(i, pred)}
      confidence={!i.code_panne && ok ? ok.confidence : null}
      status={uiStatus(i)}
      statusLabel={statusLabel(i)}
      live={p.liveIds.has(i.id)}
      time={time}
      technician={techName(i) ?? undefined}
      selected={i.id === p.selectedId}
      onSelect={() => p.onSelect(i.id)}
      progress={reached / steps.length}
      footer={
        r && from && techName(i) ? (
          <RouteCard
            title={techName(i)!}
            subtitle="On site or on the way"
            distance={{ value: crowKm(from, { lat: i.clients!.lat!, lng: i.clients!.lng! }).toFixed(1), unit: "km" }}
            eta={i.trajet_min ? { value: String(i.trajet_min), unit: "min" } : null}
            onRoute={() => p.onSelect(i.id)}
            routeLabel="Open"
          />
        ) : undefined
      }
    />
  );
}

function Queue(p: RowCtx & { loading: boolean; loadError: string | null; incoming: QueueItem[]; planned: QueueItem[] }) {
  const [allToday, setAllToday] = useState(false);
  const today = allToday ? p.planned : p.planned.slice(0, TODAY_VISIBLE);
  return (
    <RowList aria-label="Requests">
      {p.loadError && <Notice tone="danger">Could not load the queue: {p.loadError}</Notice>}
      {p.loading ? (
        <Notice>Loading…</Notice>
      ) : (
        <>
          {p.incoming.length === 0 ? (
            <Notice className="px-2">No request waiting. New requests from Kelvin appear here live.</Notice>
          ) : (
            p.incoming.map((i) => <Card key={i.id} i={i} p={p} time={hhmm(i.date_demande ?? i.created_at)} />)
          )}
          {p.planned.length > 0 && <h2 className="mt-3 px-2 text-[15px] font-medium text-(--k-muted)">{`Today · ${p.planned.length}`}</h2>}
          {today.map((i) => <Card key={i.id} i={i} p={p} time={i.creneau?.slice(0, 5)} />)}
          {p.planned.length > TODAY_VISIBLE && (
            <Button variant="ghost" className="self-start" onPress={() => setAllToday((v) => !v)}>
              {allToday ? "Show less" : `Show all ${p.planned.length}`}
            </Button>
          )}
        </>
      )}
    </RowList>
  );
}

// ───────── detail ─────────

/** Every step reflects the stored state; a step that has not happened stays greyed (todo). */
function timelineFor(i: QueueItem, d: Detail | null): TimelineStep[] {
  const imported = i.cree_par === "import";
  const rep = d?.reports[0];
  const onSite = i.statut === "en_cours";
  const reported = !!rep || (i.statut === "terminee" && !!(i.compte_rendu || i.code_panne));
  const steps: TimelineStep[] = [
    { label: imported ? "From the case files" : "Request received", at: imported ? undefined : hhmm(i.date_demande ?? i.created_at), state: "done" },
  ];
  if (!imported || i.validee_at) steps.push({ label: "Validated by the office", at: hhmm(i.validee_at), state: i.validee_at ? "done" : "todo" });
  steps.push({
    label: "Technician assigned",
    detail: i.technicien_id ? [techName(i), when(i.date_prevue, i.creneau)].filter(Boolean).join(" · ") : undefined,
    state: i.technicien_id && i.date_prevue ? "done" : "todo",
  });
  steps.push({ label: "On site", state: onSite ? "current" : i.statut === "terminee" || reported ? "done" : "todo" });
  steps.push({ label: "Report", at: hhmm(rep?.created_at), state: reported ? "done" : "todo" });
  return steps;
}

/** Dispatch notes come from the case files (French, with part and job references): the useful sentence in words, references in the tooltip. */
function dispatchNote(note: string): string {
  const rules: [RegExp, string][] = [
    [/^Pièce \S+ reçue/i, "Part received, return visit planned with the customer."],
    [/^En attente livraison pièce/i, "Waiting for a part before the return visit."],
    [/^Pièce \S+ en rupture/i, "Part out of stock; call the customer back on delivery."],
    [/^Technicien en route ou sur site/i, "Technician on the way or on site at the time of the case export."],
    [/^Appel SAV pris en charge/i, "Service call taken; slot confirmed with the floor manager."],
    [/^Dépannage urgent/i, "Urgent repair; the customer wants the arrival time confirmed."],
  ];
  for (const [re, out] of rules) if (re.test(note)) return out;
  return note
    .replace(/\([^)]*\b[A-Z]{2,}\d*(?:-[A-Z0-9]+)+[^)]*\)/g, "")
    .replace(/\b[A-Z]{2,}\d*(?:-[A-Z0-9]+)+\b/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,;])/g, "$1")
    .trim();
}

function DetailPanel({ item: i, role, prediction, realtimeLost, detail, error, suggestions, onAsk }: { item: QueueItem; role: DemoRole; prediction: Prediction | null; realtimeLost: boolean; detail: Detail | null; error: string | null; suggestions: string[]; onAsk: (q: string) => void }) {
  const openedAt = useRef(Date.now());
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);

  const writable = canWrite(role, i.site);
  const closed = i.statut === "annulee" || i.statut === "terminee";
  const decided = !!i.validee_at;
  const ok = okPred(prediction);
  const rep = detail?.reports[0];

  const run = async (f: () => Promise<void>) => {
    setBusy(true);
    setActionError(null);
    try {
      await f();
    } catch (e) {
      setActionError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  const secs = () => (Date.now() - openedAt.current) / 1000;

  const decide = (decision: "valide" | "rejete") =>
    run(async () => {
      const seconds = secs();
      await logValidation({
        id: i.id,
        decision,
        seconds,
        role,
        before: { statut: i.statut, panne_predite: ok?.label ?? null, confiance: ok?.confidence ?? null, prediction_source: ok?.source ?? null },
      });
      setFeedback(`${decision === "valide" ? "Validated" : "Rejected"} in ${Math.round(seconds)} s`);
    });

  const suggest = () => run(async () => setSlots(await proposeSlots(i.id)));

  const assign = (s: Slot) =>
    run(async () => {
      await assignTech(i.id, s, role);
      setFeedback(`Assigned to ${s.technicien_nom} · ${when(s.date, s.creneau)}`);
      setSlots(null);
    });

  const proposal = i.proposition && typeof i.proposition === "object" && !Array.isArray(i.proposition) ? (i.proposition as unknown as Proposition) : null;

  const accept = (alt?: CreneauPropose) =>
    run(async () => {
      const seconds = secs();
      await acceptProposition({ id: i.id, role, seconds, change: alt ? { technicien_id: alt.technicien_id, date: alt.date, creneau: alt.creneau } : undefined });
      const s = alt ?? proposal;
      setFeedback(`${alt ? "Changed and accepted" : "Accepted"} · ${s?.technicien_nom} · ${when(s?.date, s?.creneau)}`);
    });

  const siteName = i.site === "lyon" ? "Lyon" : "Paris";
  const confirmed = rep
    ? { label: rep.code_panne ? faultName(rep.code_panne) : "Report filed", note: rep.panne_constatee ?? undefined }
    : i.code_panne
      ? { label: faultName(i.code_panne), note: i.compte_rendu ?? undefined }
      : null;
  const off = busy || realtimeLost;

  const route = i.technicien_id ? routeOf(i) : undefined;
  const machine = machineName(i.equipements?.type) ?? i.materiel_libre;
  const brand = [i.equipements?.marque, i.equipements?.modele].filter(Boolean).join(" ");

  return (
    <Panel as="section" aria-label="Request" className="flex min-h-0 flex-col p-9!">
      <div className="flex min-h-0 flex-1 flex-wrap gap-9 overflow-y-auto">
        <div className="flex min-w-[280px] flex-1 flex-col">
          <div className="flex items-center gap-3">
            <StatusPill status={uiStatus(i)} label={statusLabel(i)} />
            <SiteBadge site={siteOf(i.site)} />
          </div>
          <h2 className="mt-6 font-display text-[32px] leading-[1.1] font-semibold tracking-[-0.02em]">{clientLabel(i)}</h2>
          <p className="mt-2 text-[17px] text-(--k-muted)">
            <span title={brand || undefined}>{machine}</span>
            {machine && (i.clients?.adresse || i.clients?.ville) ? ", " : ""}
            {[i.clients?.adresse, i.clients?.ville].filter(Boolean).join(", ")}
          </p>
          <DiagnosisStages
            className="mt-8"
            report={i.symptome}
            possibleCause={ok ? { label: faultName(ok.label), confidence: ok.confidence, note: ok.source === "stored" ? "Suggested when Kelvin took the request" : "Suggested by the diagnostic model just now" } : null}
            confirmed={confirmed}
          />
          {i.symptome && !ok && prediction && "error" in prediction && <Notice className="mt-3">Diagnostic model unavailable.</Notice>}
          {i.notes_dispatch && <p className="mt-4 text-[15px] text-(--k-muted)" title={i.notes_dispatch}>{dispatchNote(i.notes_dispatch)}</p>}
          <RecordExtras detail={detail} />
          <div className="mt-8 flex flex-wrap gap-2.5">
            {suggestions.map((q) => (
              <button key={q} type="button" onClick={() => onAsk(q)} className="min-h-[38px] max-w-full rounded-full border border-(--k-border) bg-(--k-glass) px-4 py-2 text-left text-[14px] leading-snug font-medium text-(--k-text) outline-none hover:bg-(--k-surface) focus-visible:ring-2 focus-visible:ring-(--k-text)/40">
                {q}
              </button>
            ))}
          </div>
        </div>
        {route && (
          <InterventionTimeline
            className="w-full max-w-[520px] shrink-0 self-start xl:w-[46%]"
            steps={timelineFor(i, detail)}
            eta={route.eta ? { value: route.eta.value, unit: route.eta.unit } : undefined}
            aside={<OpsMap variant="bare" focus="route" points={[]} route={route} mapboxToken={MAPBOX} />}
          />
        )}
      </div>

      <div className="mt-7 flex flex-col gap-3 rounded-[24px] bg-(--k-surface) p-5">
        {closed ? (
          <Notice>{i.statut === "annulee" ? "Cancelled." : "Done."}</Notice>
        ) : decided ? (
          <Notice>Validated by {i.validee_par ?? "the office"}{hhmm(i.validee_at) ? ` at ${hhmm(i.validee_at)}` : ""}.</Notice>
        ) : !writable ? (
          <Notice>Read only. Switch to the {siteName} office to decide.</Notice>
        ) : proposal ? (
          <>
            <p className="text-[16px]">
              <span className="text-(--k-muted)">Kelvin proposes · </span>
              {proposal.technicien_nom} · {when(proposal.date, proposal.creneau)}
            </p>
            <ValidationBar shortcuts model={null} isDisabled={off} onValidate={() => void accept()} onReject={() => void decide("rejete")} />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[15px] text-(--k-muted)">Other time</span>
              {CRENEAUX.filter((c) => c !== proposal.creneau).map((c) => (
                <Button key={c} size="sm" variant="secondary" isDisabled={off} onPress={() => void accept({ ...proposal, creneau: c })}>{c}</Button>
              ))}
            </div>
            {proposal.alternatives?.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[15px] text-(--k-muted)">Other technician</span>
                {proposal.alternatives.map((a) => (
                  <Button key={`${a.technicien_id}-${a.date}-${a.creneau}`} size="sm" variant="secondary" isDisabled={off} onPress={() => void accept(a)}>
                    {`${a.technicien_nom} · ${when(a.date, a.creneau)}`}
                  </Button>
                ))}
              </div>
            )}
          </>
        ) : i.statut === "a_planifier" ? (
          <ValidationBar shortcuts model={null} isDisabled={off} onValidate={() => void decide("valide")} onReject={() => void decide("rejete")} />
        ) : (
          <Notice>{i.technicien_id ? `Scheduled · ${[techName(i), when(i.date_prevue, i.creneau)].filter(Boolean).join(" · ")}` : "No decision needed."}</Notice>
        )}

        {writable && !closed && !i.technicien_id && !(proposal && !decided) && (
          slots === null ? (
            <Button variant="secondary" isDisabled={off} onPress={() => void suggest()}>Suggest a technician</Button>
          ) : slots.length === 0 ? (
            <Notice>No free technician in the next 3 days.</Notice>
          ) : (
            <div className="flex flex-col gap-2">
              {slots.map((s) => (
                <Button key={`${s.technicien_id}-${s.date}-${s.creneau}`} variant="secondary" isDisabled={off} onPress={() => void assign(s)}>
                  {`Assign ${s.technicien_nom} · ${when(s.date, s.creneau)} · ${s.distance_km} km`}
                </Button>
              ))}
            </div>
          )
        )}
        {feedback && <Notice className="text-center">{feedback}</Notice>}
        {actionError && <Notice tone="danger">Not saved: {actionError}</Notice>}
        {error && <Notice tone="danger">Could not load the history: {error}</Notice>}
      </div>
    </Panel>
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

function RecordExtras({ detail }: { detail: Detail | null }) {
  const transcript: TranscriptItem[] = useMemo(() => {
    if (!detail) return [];
    const out: TranscriptItem[] = [];
    for (const c of detail.calls) {
      if (c.transcript) for (const m of parseTranscript(c.transcript)) out.push({ kind: "message", channel: "appel", from: m.from, text: m.text });
    }
    for (const m of detail.messages) {
      if (m.texte) out.push({ kind: "message", channel: "whatsapp", from: m.direction === "entrant" || m.direction === "in" || m.direction === "inbound" ? "client" : "agent", text: m.texte, at: hhmm(m.created_at) });
    }
    for (const a of detail.actions) out.push({ kind: "action", label: ACTION_LABELS[a.action] ?? "Agent action", at: hhmm(a.created_at) });
    return out;
  }, [detail]);
  const medias = detail?.medias ?? [];
  const summary = "cursor-pointer list-none text-[16px] font-medium text-(--k-text) underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden";
  if (medias.length === 0 && transcript.length === 0) return null;
  return (
    <div className="mt-8 flex flex-col gap-4">
      {medias.map((m) => {
        const ctx = (m.contexte && typeof m.contexte === "object" && !Array.isArray(m.contexte) ? m.contexte : {}) as Record<string, unknown>;
        const url = process.env.NEXT_PUBLIC_SUPABASE_URL ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${m.storage_bucket}/${m.storage_path}` : undefined;
        return (
          <MediaCard
            key={m.id}
            title={m.type === "video" ? "Technician video" : "Field photo"}
            subtitle={hhmm(m.created_at)}
            videoSrc={m.type === "video" ? url : undefined}
            poster={m.type === "photo" ? url : undefined}
            chips={mediaChips(ctx)}
          />
        );
      })}
      {transcript.length > 0 && (
        <details>
          <summary className={summary}>{`Conversation · ${transcript.length}`}</summary>
          <div className="mt-4">
            <TranscriptView items={transcript} />
          </div>
        </details>
      )}
    </div>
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
    <Stack>
      <SectionHeader icon={<IconTeam size={17} />} title="Planning" hint={niceDay(day)} />
      {rows.length === 0 ? (
        <Notice>No technician working on this day.</Notice>
      ) : (
        <PlanningGrid technicians={rows} slots={[...CRENEAUX]} blocks={blocks} onMove={realtimeLost ? undefined : (b, t, s) => void move(b, t, s)} />
      )}
      {note && <Notice>{note}</Notice>}
      {error && <Notice tone="danger">Not moved: {error}</Notice>}
    </Stack>
  );
}

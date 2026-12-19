"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@heroui/react";
import {
  DiagnosisStages,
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
import { faultName } from "./_lib/faults";
import { ApprovalQueues } from "./ApprovalQueues";
import { AskBrain } from "./_components/AskBrain";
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
  const count = (st: ReturnType<typeof uiStatus>) => String([...incoming, ...planned].filter((i) => uiStatus(i) === st).length);
  const last = rt.lastUpdate ? hhmm(rt.lastUpdate.toISOString()) : null;

  return (
    <FrostShell active="bureau">
      <Page>
        <PageHeader
          title="Office console"
          subtitle={day ? niceDay(day, { long: true }) : "Loading…"}
          status={rt.state === "live" ? `Live${last ? ` · ${last}` : ""}` : rt.state === "connecting" ? "Connecting…" : "Live connection lost · decisions are disabled"}
          actions={<RoleSwitcher roles={DEMO_ROLES} value={role} onChange={pickRole} />}
        />

        <GlassPanel>
          <AskBrain
            role={role}
            site={role === "bureau_lyon" ? "lyon" : role === "bureau_paris" ? "paris" : undefined}
            interventionId={cur?.id}
            equipementId={cur?.equipement_id}
            clientId={cur?.client_id}
            contextLabel={cur ? clientLabel(cur) : null}
            suggestions={cur?.equipement_id ? [/froid|groupe|chambre|vitrine|armoire/i.test(cur.equipements?.type ?? "") ? "Dernière intervention sur ce groupe froid ?" : "Dernière intervention sur cette machine ?", "Quelles pannes reviennent chez ce client ?"] : ["Quelles pannes reviennent le plus cette semaine ?"]}
          />
        </GlassPanel>

        {loadError && <Notice tone="danger">Could not load the queue: {loadError}</Notice>}

        {loading ? null : [count("a_valider"), count("nouveau"), count("probleme")].every((c) => c === "0") ? (
          <Notice>Nothing waiting.</Notice>
        ) : (
          <PageGrid columns="3">
            <KpiTile label="To validate" value={count("a_valider")} />
            <KpiTile label="To schedule" value={count("nouveau")} />
            <KpiTile label="Issues" value={count("probleme")} />
          </PageGrid>
        )}

        <PageGrid columns="console">
          <Queue loading={loading} incoming={incoming} planned={planned} selectedId={selectedId} onSelect={setSelectedId} liveIds={liveIds} predictionFor={predictionFor} />
          {cur ? (
            <DetailPanel key={cur.id} item={cur} role={role} prediction={predictionFor(cur)} realtimeLost={rt.state === "lost"} detail={detail} error={detailError} />
          ) : (
            <Stack>
              <SectionHeader icon={<IconJob size={17} />} title="Request" />
              <GlassPanel><Notice>{loading ? "Loading…" : "Select a request in the queue."}</Notice></GlassPanel>
            </Stack>
          )}
          <Side cur={cur} detail={detail} />
        </PageGrid>

        <ApprovalQueues role={role} />

        {day && <Planning day={day} planned={planned} techs={techs} role={role} realtimeLost={rt.state === "lost"} />}

        <Notice>Fault names are inferred from customer reports (the case data has no official labels). The diagnostic model learned from Île-de-France; Lyon has no fault codes yet.</Notice>
      </Page>
    </FrostShell>
  );
}

// ───────── queue ─────────

function Rows({ items, p, timeOf, withCause }: { items: QueueItem[]; p: { selectedId: string | null; onSelect: (id: string) => void; liveIds: Set<string>; predictionFor: (i: QueueItem) => Prediction | null }; timeOf: (i: QueueItem) => string | undefined; withCause?: boolean }) {
  return (
    <RowList>
      {items.map((i) => {
        const ok = withCause ? okPred(p.predictionFor(i)) : null;
        return (
          <InterventionRow
            key={i.id}
            client={clientLabel(i)}
            site={siteOf(i.site)}
            equipment={equipmentLabel(i)}
            predictedFault={ok ? `Possible cause · ${faultName(ok.label)}` : ""}
            confidence={ok?.confidence ?? null}
            status={uiStatus(i)}
            statusLabel={statusLabel(i)}
            live={p.liveIds.has(i.id)}
            time={timeOf(i)}
            technician={techName(i) ?? undefined}
            selected={i.id === p.selectedId}
            onSelect={() => p.onSelect(i.id)}
          />
        );
      })}
    </RowList>
  );
}

function Queue(p: {
  loading: boolean;
  incoming: QueueItem[];
  planned: QueueItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  liveIds: Set<string>;
  predictionFor: (i: QueueItem) => Prediction | null;
}) {
  const [allToday, setAllToday] = useState(false);
  return (
    <Stack>
      <SectionHeader icon={<IconConsole size={17} />} title="Requests" hint={p.loading ? undefined : String(p.incoming.length)} />
      {p.loading ? (
        <Notice>Loading…</Notice>
      ) : p.incoming.length === 0 ? (
        <Notice>No request waiting. New requests from Kelvin appear here live.</Notice>
      ) : (
        <Rows items={p.incoming} p={p} withCause timeOf={(i) => hhmm(i.date_demande ?? i.created_at)} />
      )}
      <SectionHeader icon={<IconTeam size={17} />} title="Today" hint={p.loading ? undefined : String(p.planned.length)} className="mt-3" />
      {p.loading ? null : p.planned.length === 0 ? (
        <Notice>Nothing planned today.</Notice>
      ) : (
        <>
          <Rows items={allToday ? p.planned : p.planned.slice(0, TODAY_VISIBLE)} p={p} timeOf={(i) => i.creneau?.slice(0, 5)} />
          {p.planned.length > TODAY_VISIBLE && (
            <Button variant="ghost" className="self-start" onPress={() => setAllToday((v) => !v)}>
              {allToday ? "Show less" : `Show all ${p.planned.length}`}
            </Button>
          )}
        </>
      )}
    </Stack>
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

function DetailPanel({ item: i, role, prediction, realtimeLost, detail, error }: { item: QueueItem; role: DemoRole; prediction: Prediction | null; realtimeLost: boolean; detail: Detail | null; error: string | null }) {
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

  return (
    <Stack>
      <SectionHeader icon={<IconJob size={17} />} title="Request" aside={<><SiteBadge site={siteOf(i.site)} /><StatusPill status={uiStatus(i)} label={statusLabel(i)} /></>} />
      <GlassPanel>
        <div className="font-display text-[24px] leading-[1.15] font-medium tracking-[-0.01em]">{clientLabel(i)}</div>
        <p className="mt-1.5 text-[16px] text-(--k-muted)">{[equipmentLabel(i), [i.clients?.adresse, i.clients?.ville].filter(Boolean).join(", ")].filter(Boolean).join(", ")}</p>
        <DiagnosisStages
          className="mt-6"
          report={i.symptome}
          possibleCause={ok ? { label: faultName(ok.label), confidence: ok.confidence, note: ok.source === "stored" ? "Suggested when Kelvin took the request" : "Suggested by the diagnostic model just now" } : null}
          confirmed={confirmed}
        />
        {i.symptome && !ok && prediction && "error" in prediction && <Notice className="mt-3">Diagnostic model unavailable.</Notice>}
        {i.notes_dispatch && <p className="mt-3 text-[15px] text-(--k-muted)" title={i.notes_dispatch}>{dispatchNote(i.notes_dispatch)}</p>}

        <div className="mt-7 flex flex-col gap-3">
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
          ) : (
            <ValidationBar shortcuts model={null} isDisabled={off} onValidate={() => void decide("valide")} onReject={() => void decide("rejete")} />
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
      </GlassPanel>
    </Stack>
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

function Side({ cur, detail }: { cur: QueueItem | null; detail: Detail | null }) {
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
    for (const a of detail.actions) out.push({ kind: "action", label: ACTION_LABELS[a.action] ?? "Agent action", at: hhmm(a.created_at) });
    return out;
  }, [detail]);

  if (!cur) return <div />;
  const medias = detail?.medias ?? [];
  const summary = "cursor-pointer list-none text-[16px] font-medium text-(--k-text) underline-offset-4 hover:underline [&::-webkit-details-marker]:hidden";

  return (
    <Stack>
      <SectionHeader icon={<IconTeam size={17} />} title="On the way" />
      <InterventionTimeline
        steps={timelineFor(cur, detail)}
        eta={route?.eta ? { value: route.eta.value, unit: route.eta.unit } : undefined}
        aside={route ? <OpsMap variant="bare" focus="route" points={[]} route={route} mapboxToken={MAPBOX} /> : undefined}
      />
      {medias.length > 0 && (
        <Stack>
          <SectionHeader icon={<IconChat size={17} />} title="Field video" />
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
        </Stack>
      )}
      <details>
        <summary className={summary}>Conversation{detail ? ` · ${transcript.length}` : ""}</summary>
        <div className="mt-4">
          {!detail ? <Notice>Loading…</Notice> : transcript.length === 0 ? <Notice>No call or message for this request.</Notice> : <TranscriptView items={transcript} />}
        </div>
      </details>
    </Stack>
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

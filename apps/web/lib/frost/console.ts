"use client";
/**
 * Console data layer: what ConsoleScreen needs, nothing visual. Every value comes from the base
 * (interventions, rapports, medias, validations…); every action writes through an RPC.
 * Test rows are excluded unless the URL has ?tests=1.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toUiStatus, toUiStatusLabel, type InterventionStatus, type TimelineStep, type TranscriptItem } from "@kaoly/ui";
import { CRENEAUX, type CreneauPropose, type Proposition } from "@kaoly/shared";
import { db } from "../../app/bureau/_lib/supabase";
import { canWrite, type DemoRole } from "../../app/bureau/_lib/roles";
import {
  acceptProposition,
  assignTech,
  clientLabel,
  crowKm,
  fetchOne,
  friendlyError,
  hhmm,
  logValidation,
  niceDay,
  parseTranscript,
  proposeSlots,
  showTests,
  techName,
  type Detail,
  type QueueItem,
  type Slot,
} from "../../app/bureau/_lib/data";
import { useDetail, usePredictions, useQueue, type Prediction, type RealtimeState } from "../../app/bureau/_lib/useBureau";
import { issueOf, machine, type Issue, type Label } from "./labels";

export type Site = "paris" | "lyon";
export type Technician = { id: string; name: string };
/** Straight line from the technician's agency (the only position in the case data) to the customer; etaMin only if a planned travel time is stored. */
export type CardRoute = { client: string; city: string | null; distanceKm: number; distanceKind: "straight_line_from_agency"; etaMin: number | null };

export type ConsoleCard = {
  id: string;
  client: string;
  site: Site;
  /** "Today" (planned on the demo day) or "request" (open request created live by Kelvin or the office). */
  group: "request" | "today";
  technician: Technician | null;
  issue: Issue;
  /** "08:00-10:00" when scheduled, else null. */
  slot: string | null;
  /** Request time (HH:MM, Paris) for live requests. */
  receivedAt: string | null;
  status: InterventionStatus;
  statusLabel: string;
  /** Steps reached / total, from the stored state (see steps in the record). */
  progress: number | null;
  /** Technician assigned and both positions known. */
  route: CardRoute | null;
  /** true while the record says the technician is on site (statut en_cours). */
  onSite: boolean;
  /** Arrived through Realtime in the last 10 s. */
  live: boolean;
};

export type ConsoleRecord = {
  id: string;
  client: string;
  clientId: string | null;
  equipmentId: string | null;
  site: Site;
  address: string | null;
  city: string | null;
  /** tel: link target, from clients.telephone. */
  phone: string | null;
  machine: (Label & { brand: string | null }) | null;
  /** The customer's own words (interventions.symptome), French as stored. */
  customerWords: string | null;
  likelyCause: (Label & { confidence: number; source: "stored" | "live" }) | null;
  /** null while the model is being asked; "unavailable" on error. */
  likelyCauseState: "ready" | "asking" | "unavailable" | "none";
  confirmed: (Label & { note: string | null }) | null;
  /** Dispatch note in words; raw text (with part / job references) in noteRaw for a tooltip. */
  note: string | null;
  noteRaw: string | null;
  video: { url: string; durationSec: number | null; context: Record<string, unknown> } | null;
  photos: { url: string }[];
  status: InterventionStatus;
  statusLabel: string;
  technician: Technician | null;
  slot: string | null;
  dayLabel: string | null;
  steps: TimelineStep[];
  transcript: TranscriptItem[];
  /** Kelvin's proposal waiting for the office, with the in-one-gesture changes. */
  proposal: {
    by: string;
    technician: Technician;
    date: string;
    dayLabel: string;
    slot: string;
    distanceKm: number | null;
    otherSlots: string[];
    otherTechnicians: (CreneauPropose & { dayLabel: string })[];
  } | null;
  /** What the decision area can do right now. */
  decision: "approve_proposal" | "validate_request" | "suggest_technician" | "done" | "closed" | "read_only" | "none";
  decisionText: string | null;
};

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const site = (s: string): Site => (s === "lyon" ? "lyon" : "paris");
const uiStatus = (i: QueueItem) => toUiStatus(i.statut, { valideeAt: i.validee_at, creePar: i.cree_par });
const statusLabel = (i: QueueItem) => (i.statut === "a_planifier" && !i.validee_at ? "To validate" : toUiStatusLabel(i.statut));
const okPred = (p: Prediction | null) => (p && "label" in p ? p : null);
const tech = (i: QueueItem): Technician | null => (i.technicien_id ? { id: i.technicien_id, name: techName(i) ?? i.technicien_id } : null);
const mediaUrl = (bucket: string, path: string) => (SUPABASE_URL ? `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}` : null);

const ACTION_LABELS: Record<string, string> = {
  find_client: "Customer found",
  create_intervention: "Request created",
  propose_slot: "Slots proposed",
  propose_and_store: "Slot proposed",
  assign_tech: "Technician assigned",
  accept_proposition: "Proposal accepted",
  log_validation: "Office decision",
  write_report: "Report written",
  add_media: "Media added",
};

/** Every step reflects the stored state; a step that has not happened is "todo". */
export function stepsOf(i: QueueItem, d: Detail | null): TimelineStep[] {
  const imported = i.cree_par === "import";
  const rep = d?.reports[0];
  const reported = !!rep || (i.statut === "terminee" && !!(i.compte_rendu || i.code_panne));
  const steps: TimelineStep[] = [{ label: imported ? "From the case files" : "Request received", at: imported ? undefined : hhmm(i.date_demande ?? i.created_at), state: "done" }];
  if (!imported || i.validee_at) steps.push({ label: "Validated by the office", at: hhmm(i.validee_at), state: i.validee_at ? "done" : "todo" });
  steps.push({
    label: "Technician assigned",
    detail: i.technicien_id ? [techName(i), niceDay(i.date_prevue), i.creneau].filter(Boolean).join(" · ") : undefined,
    state: i.technicien_id && i.date_prevue ? "done" : "todo",
  });
  steps.push({ label: "On site", state: i.statut === "en_cours" ? "current" : i.statut === "terminee" || reported ? "done" : "todo" });
  steps.push({ label: "Report", at: hhmm(rep?.created_at), state: reported ? "done" : "todo" });
  return steps;
}

/** Dispatch notes come from the case files (French, with part and job references): the useful sentence in words. */
export function dispatchNote(note: string): string {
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

function routeOf(i: QueueItem): CardRoute | null {
  if (!i.technicien_id || i.clients?.lat == null || i.clients?.lng == null || i.employes?.lat == null || i.employes?.lng == null) return null;
  return {
    client: clientLabel(i),
    city: i.clients?.ville ?? null,
    distanceKm: Math.round(crowKm({ lat: i.employes.lat, lng: i.employes.lng }, { lat: i.clients.lat, lng: i.clients.lng }) * 10) / 10,
    distanceKind: "straight_line_from_agency",
    etaMin: i.trajet_min ?? null,
  };
}

function cardOf(i: QueueItem, pred: Prediction | null, group: ConsoleCard["group"], live: boolean): ConsoleCard {
  const steps = stepsOf(i, null);
  const ok = okPred(pred);
  return {
    id: i.id,
    client: clientLabel(i),
    site: site(i.site),
    group,
    technician: tech(i),
    issue: issueOf({ confirmedCode: i.code_panne, predicted: ok, machineType: i.equipements?.type, freeText: i.materiel_libre }),
    slot: i.creneau ?? null,
    receivedAt: group === "request" ? hhmm(i.date_demande ?? i.created_at) ?? null : null,
    status: uiStatus(i),
    statusLabel: statusLabel(i),
    // Real progress of the job itself: only once the technician is on site or done. Nothing to show before.
    progress: i.statut === "en_cours" || i.statut === "terminee" ? (steps.filter((s) => s.state === "done").length + (i.statut === "en_cours" ? 0.5 : 0)) / steps.length : null,
    route: routeOf(i),
    onSite: i.statut === "en_cours",
    live,
  };
}

function transcriptOf(d: Detail | null): TranscriptItem[] {
  if (!d) return [];
  const out: TranscriptItem[] = [];
  for (const c of d.calls) if (c.transcript) for (const m of parseTranscript(c.transcript)) out.push({ kind: "message", channel: "appel", from: m.from, text: m.text });
  for (const m of d.messages) {
    if (m.texte) out.push({ kind: "message", channel: "whatsapp", from: m.direction === "entrant" || m.direction === "in" || m.direction === "inbound" ? "client" : "agent", text: m.texte, at: hhmm(m.created_at) });
  }
  for (const a of d.actions) out.push({ kind: "action", label: ACTION_LABELS[a.action] ?? "Agent action", at: hhmm(a.created_at) });
  return out;
}

/**
 * The Console for one demo role: today's list, the open record, its actions.
 * `select(id)` opens a record (any id, e.g. a Brain source, even outside today's list).
 */
export function useConsole(role: DemoRole, opts?: { initialId?: string | null }) {
  const q = useQueue();
  const mine = useCallback((i: QueueItem) => role === "ceo" || i.site === (role === "bureau_lyon" ? "lyon" : "paris"), [role]);
  const incoming = useMemo(() => q.incoming.filter(mine), [q.incoming, mine]);
  const planned = useMemo(() => q.planned.filter(mine), [q.planned, mine]);

  // A record outside today's list (opened from a Brain source).
  const [extra, setExtra] = useState<QueueItem | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(opts?.initialId ?? null);
  useEffect(() => {
    const id = opts?.initialId;
    if (!id) return;
    let off = false;
    setSelectedId(id);
    fetchOne(id).then((row) => !off && setExtra(row)).catch(() => !off && setExtra(null));
    return () => {
      off = true;
    };
  }, [opts?.initialId]);

  const predItems = useMemo(() => (extra ? [...incoming, extra] : incoming), [incoming, extra]);
  const predictionFor = usePredictions(predItems);

  const all = useMemo(() => {
    const m = new Map<string, QueueItem>();
    for (const i of [...incoming, ...planned]) m.set(i.id, i);
    if (extra && !m.has(extra.id)) m.set(extra.id, extra);
    return m;
  }, [incoming, planned, extra]);
  useEffect(() => {
    if (selectedId && (all.has(selectedId) || selectedId === opts?.initialId)) return;
    const first = incoming[0] ?? planned[0];
    setSelectedId(first ? first.id : null);
  }, [all, incoming, planned, selectedId, opts?.initialId]);

  const cards: ConsoleCard[] = useMemo(
    () => [
      ...incoming.map((i) => cardOf(i, predictionFor(i), "request", q.liveIds.has(i.id))),
      ...planned.filter((i) => !incoming.some((x) => x.id === i.id)).map((i) => cardOf(i, predictionFor(i), "today", q.liveIds.has(i.id))),
    ],
    [incoming, planned, predictionFor, q.liveIds],
  );

  const cur = selectedId ? all.get(selectedId) ?? null : null;
  const record = useRecord(cur, cur ? predictionFor(cur) : null, role, q.rt);

  return {
    day: q.day,
    dayLabel: q.day ? niceDay(q.day, { long: true }) ?? null : null,
    cards,
    loading: q.loading,
    error: q.loadError,
    realtime: q.rt as RealtimeState,
    selectedId,
    select: setSelectedId,
    record,
    /** Raw rows, for the planning grid. */
    planned,
    technicians: q.techs,
  };
}

/** One record and its actions. Each action writes through an RPC and records the decision time. */
export function useRecord(i: QueueItem | null, prediction: Prediction | null, role: DemoRole, rt: RealtimeState) {
  const { detail, error: detailError } = useDetail(i?.id ?? null);
  const openedAt = useRef(Date.now());
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [slots, setSlots] = useState<Slot[] | null>(null);
  useEffect(() => {
    openedAt.current = Date.now();
    setFeedback(null);
    setError(null);
    setSlots(null);
  }, [i?.id]);

  const run = useCallback(async (f: () => Promise<string>) => {
    setBusy(true);
    setError(null);
    try {
      setFeedback(await f());
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }, []);
  const secs = () => (Date.now() - openedAt.current) / 1000;

  const data: ConsoleRecord | null = useMemo(() => {
    if (!i) return null;
    const ok = okPred(prediction);
    const rep = detail?.reports[0];
    const proposal = i.proposition && typeof i.proposition === "object" && !Array.isArray(i.proposition) ? (i.proposition as unknown as Proposition) : null;
    const closed = i.statut === "annulee" || i.statut === "terminee";
    const writable = canWrite(role, i.site);
    const medias = detail?.medias ?? [];
    const video = medias.find((m) => m.type === "video");
    const confirmedCode = rep?.code_panne ?? i.code_panne;
    const m = machine(i.equipements?.type);
    const decision: ConsoleRecord["decision"] = closed
      ? "closed"
      : i.validee_at
        ? "done"
        : !writable
          ? "read_only"
          : proposal
            ? "approve_proposal"
            : i.statut === "a_planifier"
              ? i.technicien_id
                ? "validate_request"
                : "suggest_technician"
              : "none";
    const siteName = i.site === "lyon" ? "Lyon" : "Paris";
    return {
      id: i.id,
      client: clientLabel(i),
      clientId: i.client_id ?? null,
      equipmentId: i.equipement_id ?? null,
      site: site(i.site),
      address: i.clients?.adresse ?? null,
      city: i.clients?.ville ?? null,
      phone: i.clients?.telephone ?? null,
      machine: m ? { ...m, brand: [i.equipements?.marque, i.equipements?.modele].filter(Boolean).join(" ") || null } : null,
      customerWords: i.symptome ?? null,
      likelyCause: ok ? { ...issueOf({ predicted: ok }), confidence: ok.confidence, source: ok.source } : null,
      likelyCauseState: ok ? "ready" : !i.symptome ? "none" : prediction && "error" in prediction ? "unavailable" : "asking",
      confirmed: confirmedCode || rep
        ? { ...(issueOf({ confirmedCode: confirmedCode ?? "AUTRE" })), label: confirmedCode ? issueOf({ confirmedCode }).label : "Report filed", note: rep?.panne_constatee ?? i.compte_rendu ?? null }
        : null,
      note: i.notes_dispatch ? dispatchNote(i.notes_dispatch) : null,
      noteRaw: i.notes_dispatch ?? null,
      video: video ? { url: mediaUrl(video.storage_bucket, video.storage_path) ?? "", durationSec: (video as { duree_sec?: number | null }).duree_sec ?? null, context: (video.contexte && typeof video.contexte === "object" && !Array.isArray(video.contexte) ? video.contexte : {}) as Record<string, unknown> } : null,
      photos: medias.filter((x) => x.type === "photo").map((x) => ({ url: mediaUrl(x.storage_bucket, x.storage_path) ?? "" })),
      status: uiStatus(i),
      statusLabel: statusLabel(i),
      technician: tech(i),
      slot: i.creneau ?? null,
      dayLabel: niceDay(i.date_prevue) ?? null,
      steps: stepsOf(i, detail),
      transcript: transcriptOf(detail),
      proposal: proposal
        ? {
            by: proposal.propose_par,
            technician: { id: proposal.technicien_id, name: proposal.technicien_nom },
            date: proposal.date,
            dayLabel: niceDay(proposal.date) ?? proposal.date,
            slot: proposal.creneau,
            distanceKm: proposal.distance_km ?? null,
            otherSlots: CRENEAUX.filter((c) => c !== proposal.creneau),
            otherTechnicians: (proposal.alternatives ?? []).map((a) => ({ ...a, dayLabel: niceDay(a.date) ?? a.date })),
          }
        : null,
      decision,
      decisionText:
        decision === "closed"
          ? i.statut === "annulee" ? "Cancelled." : "Done."
          : decision === "done"
            ? `Validated by ${i.validee_par ?? "the office"}${hhmm(i.validee_at) ? ` at ${hhmm(i.validee_at)}` : ""}.`
            : decision === "read_only"
              ? `Read only. Switch to the ${siteName} office to decide.`
              : decision === "none" && i.technicien_id
                ? `Scheduled · ${[techName(i), niceDay(i.date_prevue), i.creneau].filter(Boolean).join(" · ")}`
                : null,
    };
  }, [i, prediction, detail, role]);

  const blocked = busy || rt.state === "lost";
  const before = () => {
    const ok = okPred(prediction);
    return { statut: i?.statut, panne_predite: ok?.label ?? null, confiance: ok?.confidence ?? null, prediction_source: ok?.source ?? null };
  };

  /** ✓ — accept Kelvin's proposal (accept_proposition), else validate the request (log_validation). */
  const onApprove = !i || !data || blocked || !["approve_proposal", "validate_request", "suggest_technician"].includes(data.decision)
    ? null
    : () =>
        run(async () => {
          const s = secs();
          if (data.proposal) {
            await acceptProposition({ id: i.id, role, seconds: s });
            return `Accepted · ${data.proposal.technician.name} · ${data.proposal.dayLabel} · ${data.proposal.slot}`;
          }
          await logValidation({ id: i.id, decision: "valide", seconds: s, role, before: before() });
          return `Validated in ${Math.round(s)} s`;
        });

  /** ✕ — reject (log_validation rejete). */
  const onReject = !i || !data || blocked || !["approve_proposal", "validate_request", "suggest_technician"].includes(data.decision)
    ? null
    : () =>
        run(async () => {
          const s = secs();
          await logValidation({ id: i.id, decision: "rejete", seconds: s, role, before: before() });
          return `Rejected in ${Math.round(s)} s`;
        });

  /** Change Kelvin's proposal in one gesture (accept_proposition with a change → decision "modifie"). */
  const onChange = !i || !data?.proposal || blocked || data.decision !== "approve_proposal"
    ? null
    : (change: { slot?: string; alternative?: CreneauPropose }) =>
        run(async () => {
          const p = data.proposal!;
          const to = change.alternative
            ? { technicien_id: change.alternative.technicien_id, date: change.alternative.date, creneau: change.alternative.creneau, name: change.alternative.technicien_nom }
            : { technicien_id: p.technician.id, date: p.date, creneau: change.slot ?? p.slot, name: p.technician.name };
          await acceptProposition({ id: i.id, role, seconds: secs(), change: to });
          return `Changed and accepted · ${to.name} · ${niceDay(to.date)} · ${to.creneau}`;
        });

  /** Nearest free technicians (propose_slot), then assign one (assign_tech). */
  const onSuggest = !i || !data || blocked || data.decision !== "suggest_technician" ? null : () => run(async () => { const s = await proposeSlots(i.id); setSlots(s); return s.length ? `${s.length} slots found` : "No free technician in the next 3 days."; });
  const onAssign = !i || blocked ? null : (s: Slot) => run(async () => { await assignTech(i.id, s, role); setSlots(null); return `Assigned to ${s.technicien_nom} · ${niceDay(s.date)} · ${s.creneau}`; });

  return {
    data,
    busy,
    feedback,
    error: error ?? detailError,
    onApprove,
    onReject,
    /** Dictation is not built: null, so the screen hides the button (no dead button). */
    onDictate: null as null | (() => void),
    onChange,
    onSuggest,
    slots: slots?.map((s) => ({ ...s, dayLabel: niceDay(s.date) ?? s.date })) ?? null,
    onAssign,
  };
}

// ───────── quotes and invoices waiting for the office ─────────

export type ApprovalItem = { id: string; kind: "quote" | "invoice"; client: string; site: Site; amount: number | null; canDecide: boolean };

/** Quotes to send and draft invoices to issue; each decision goes through log_validation (valide / modifie / rejete). */
export function useApprovals(role: DemoRole) {
  const [quotes, setQuotes] = useState<ApprovalItem[] | null>(null);
  const [invoices, setInvoices] = useState<ApprovalItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const shownAt = useRef(Date.now());
  const mine = useCallback((s: string | null) => role === "ceo" || s === (role === "bureau_lyon" ? "lyon" : "paris"), [role]);

  const load = useCallback(async () => {
    let qq = db().from("devis").select("id, site, montant_ht, date_demande, clients(raison_sociale)").eq("statut", "a_envoyer");
    if (!showTests()) qq = qq.eq("est_test", false);
    const dq = showTests()
      ? db().from("factures").select("id, site, montant_ht, created_at, clients(raison_sociale)").eq("statut", "brouillon").order("created_at", { ascending: true }).limit(100)
      : db().from("v_factures_brouillon").select("*").order("created_at", { ascending: true }).limit(100);
    const [qr, dr] = await Promise.all([qq.order("date_demande", { ascending: true }).limit(100), dq]);
    if (qr.error || dr.error) return setError(friendlyError("Loading the approval queues", (qr.error ?? dr.error)!).message);
    type Row = { id: string | null; site: string | null; montant_ht: number | null; raison_sociale?: string | null; clients?: { raison_sociale: string } | null };
    const map = (kind: ApprovalItem["kind"]) => (r: Row): ApprovalItem => ({
      id: r.id ?? "",
      kind,
      client: r.raison_sociale ?? r.clients?.raison_sociale ?? "Customer",
      site: site(r.site ?? ""),
      amount: r.montant_ht,
      canDecide: !!r.id && canWrite(role, r.site ?? ""),
    });
    setQuotes(((qr.data ?? []) as unknown as Row[]).filter((r) => mine(r.site)).map(map("quote")));
    setInvoices(((dr.data ?? []) as unknown as Row[]).filter((r) => mine(r.site)).map(map("invoice")));
    setError(null);
    shownAt.current = Date.now();
  }, [role, mine]);

  useEffect(() => {
    void load();
    const ch = db()
      .channel(`approvals-${role}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "rapports" }, () => void load())
      .subscribe();
    return () => {
      void db().removeChannel(ch);
    };
  }, [load, role]);

  const decide = async (it: ApprovalItem, decision: "valide" | "modifie" | "rejete", amount?: number) => {
    setBusy(it.id);
    setFeedback(null);
    try {
      const { error: e } = await db().rpc("log_validation", {
        p_objet_type: it.kind === "quote" ? "devis" : "facture",
        p_objet_id: it.id,
        p_decision: decision,
        p_duree_sec: Math.round((Date.now() - shownAt.current) / 100) / 10,
        p_role: role,
        ...(decision === "modifie" && amount != null ? { p_apres: { montant_ht: amount } } : {}),
      });
      if (e) throw friendlyError("Saving the decision", e);
      const what = it.kind === "quote" ? "Quote" : "Invoice";
      setFeedback(decision === "rejete" ? `${what} for ${it.client} cancelled` : decision === "modifie" ? `${what} for ${it.client} corrected to ${amount} € and ${it.kind === "quote" ? "sent" : "issued"}` : `${what} for ${it.client} ${it.kind === "quote" ? "sent" : "issued"}`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  return {
    quotes,
    invoices,
    loading: quotes === null || invoices === null,
    error,
    busyId: busy,
    feedback,
    /** Send a quote / issue an invoice as is. */
    approve: (it: ApprovalItem) => decide(it, "valide"),
    /** Correct the amount (excl. tax) and send / issue in one gesture. */
    amend: (it: ApprovalItem, amountExclTax: number) => decide(it, "modifie", Math.round(amountExclTax * 100) / 100),
    cancel: (it: ApprovalItem) => decide(it, "rejete"),
  };
}

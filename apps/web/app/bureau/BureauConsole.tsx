"use client";
/**
 * /bureau — ConsoleScreen (packages/ui/screens) fed with real data:
 * useConsole (today's requests and the open record), useApprovals (quotes and draft invoices), useAsk (the Brain).
 * No layout of our own: everything else lives in the other screens.
 */
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ConsoleScreen, EmptyState, IconInbox, ScreenShell, type ConsoleAttachment, type ConsoleDetail, type ConsoleRequest } from "@kaoly/ui";
import { DEMO_ROLES, isDemoRole, readStoredRole, storeRole, type DemoRole } from "./_lib/roles";
import { useApprovals, useConsole, type ApprovalItem, type ConsoleCard, type ConsoleRecord } from "../../lib/frost/console";
import { useAsk } from "./_components/AskBrain";

const HREFS = { console: "/bureau", cockpit: "/ceo", brain: "/labo", map: "/map", call: "/call" } as const;
const ROLES = DEMO_ROLES.map((r) => ({ id: r.id, label: r.label }));
/** Approvals shown in the stack (oldest first): the rest waits its turn. */
const APPROVALS_VISIBLE = 3;

const slotText = (s: string | null | undefined) => (s ? s.replace(/\s*-\s*/, " – ") : null);
const euros = (n: number | null) => (n == null ? null : new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: n % 1 ? 2 : 0 }).format(n));
const duration = (sec: number | null) => (sec == null ? null : `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}`);
const approvalKey = (it: ApprovalItem) => `${it.kind}:${it.id}`;

function requestOf(c: ConsoleCard): ConsoleRequest {
  return {
    id: c.id,
    title: c.issue.label,
    slot: slotText(c.slot),
    technician: c.technician,
    client: { name: c.client, place: c.route?.city ?? null },
    site: c.site,
    fault: c.issue.icon,
    status: c.status,
    progress: c.progress,
    // The peach route card only while the technician is on the job (en_cours): a planned visit is not a trip.
    route: c.route && c.onSite
      ? { distance: { value: c.route.distanceKm.toFixed(1), unit: "km" }, eta: c.route.etaMin != null ? { value: String(c.route.etaMin), unit: "min" } : null }
      : null,
  };
}

/** A record opened from a Brain source, outside today's list. */
function requestOfRecord(r: ConsoleRecord): ConsoleRequest {
  const what = r.confirmed ?? r.likelyCause ?? r.machine;
  return {
    id: r.id,
    title: what?.label ?? "Request",
    slot: slotText(r.slot),
    technician: r.technician,
    client: { name: r.client, place: r.city },
    site: r.site,
    fault: what?.icon ?? null,
    status: r.status,
  };
}

function requestOfApproval(it: ApprovalItem): ConsoleRequest {
  const amount = euros(it.amount);
  return {
    id: approvalKey(it),
    title: [it.kind === "quote" ? "Quote to send" : "Invoice to issue", amount && `${amount} excl. VAT`].filter(Boolean).join(" · "),
    client: { name: it.client },
    site: it.site,
  };
}

function detailOf(r: ConsoleRecord): ConsoleDetail {
  const attachments: ConsoleAttachment[] = [];
  if (r.video?.url) attachments.push({ id: "video", kind: "video", title: "Field video", meta: duration(r.video.durationSec), videoSrc: r.video.url, href: r.video.url });
  r.photos.forEach((p, k) => p.url && attachments.push({ id: `photo-${k}`, kind: "photo", title: "Field photo", thumb: p.url, href: p.url }));
  const p = r.proposal;
  return {
    quote: r.customerWords,
    cause: r.confirmed ? r.confirmed.label : r.likelyCause ? `${r.likelyCause.label} (${Math.round(r.likelyCause.confidence * 100)} %)` : null,
    causeConfirmed: !!r.confirmed,
    attachments,
    callHref: r.phone ? `tel:${r.phone.replace(/[^\d+]/g, "")}` : null,
    hint: p ? [p.technician.name, p.dayLabel, slotText(p.slot)].filter(Boolean).join(" · ") : null,
  };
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
    u.searchParams.delete("intervention");
    window.history.replaceState(null, "", u);
  };

  const c = useConsole(role, { initialId: params.get("intervention") });
  const ap = useApprovals(role);
  const rec = c.record;
  const r = rec.data;

  // The open item: an intervention (useConsole) or a quote / invoice (useApprovals).
  const [approvalId, setApprovalId] = useState<string | null>(null);
  const approvals = useMemo(
    () => [...(ap.quotes ?? []).slice(0, APPROVALS_VISIBLE), ...(ap.invoices ?? []).slice(0, APPROVALS_VISIBLE)],
    [ap.quotes, ap.invoices],
  );
  const approval = approvals.find((it) => approvalKey(it) === approvalId) ?? null;
  useEffect(() => {
    if (approvalId && !approval) setApprovalId(null);
  }, [approvalId, approval]);

  const brain = useAsk({
    role,
    site: role === "bureau_lyon" ? "lyon" : role === "bureau_paris" ? "paris" : undefined,
    interventionId: approval ? null : r?.id,
    equipementId: approval ? null : r?.equipmentId,
    clientId: approval ? null : r?.clientId,
  });

  const requests: ConsoleRequest[] = useMemo(() => {
    const cards = c.cards.map(requestOf);
    const incoming = cards.filter((_, k) => c.cards[k].group === "request");
    const today = cards.filter((_, k) => c.cards[k].group === "today");
    const extra = r && !c.cards.some((x) => x.id === r.id) ? [requestOfRecord(r)] : [];
    return [...extra, ...incoming, ...approvals.map(requestOfApproval), ...today];
  }, [c.cards, r, approvals]);

  const select = (id: string) => {
    brain.reset();
    const it = approvals.find((x) => approvalKey(x) === id);
    if (it) return setApprovalId(approvalKey(it));
    setApprovalId(null);
    c.select(id);
  };

  const lost = c.realtime.state === "lost";
  const status = approval ? (ap.error ?? ap.feedback) : lost ? "Connection lost" : (rec.error ?? rec.feedback);
  const aside = status ? <span role="status" className="max-w-[40%] text-right text-[15px] leading-snug text-(--k-muted)">{status}</span> : undefined;

  const decideApproval = approval && approval.canDecide && !ap.busyId;
  const screen = c.loading ? (
    <EmptyState icon={<IconInbox size={30} />} label="Loading" />
  ) : c.error ? (
    <EmptyState icon={<IconInbox size={30} />} label={c.error} tone="peach" />
  ) : (
    <ConsoleScreen
      requests={requests}
      selectedId={approval ? approvalKey(approval) : c.selectedId}
      onSelect={select}
      detail={approval ? {} : r ? detailOf(r) : null}
      onApprove={approval ? (decideApproval ? () => void ap.approve(approval) : undefined) : (rec.onApprove ?? undefined)}
      onReject={approval ? (decideApproval ? () => void ap.cancel(approval) : undefined) : (rec.onReject ?? undefined)}
      onVoice={approval ? undefined : (rec.onDictate ?? undefined)}
      decisionDisabled={approval ? !!ap.busyId : rec.busy}
      aside={aside}
      ask={{
        value: brain.value,
        onChange: brain.setValue,
        onSubmit: (q) => void brain.ask(q),
        status: brain.status,
        answer: brain.answer,
        sources: brain.sources,
        error: brain.error,
        onClose: brain.reset,
      }}
    />
  );

  return (
    <ScreenShell active="console" hrefs={HREFS} homeHref="/" user={{ id: role, name: DEMO_ROLES.find((x) => x.id === role)?.label ?? "Office" }} roles={ROLES} role={role} onRoleChange={pickRole}>
      {screen}
    </ScreenShell>
  );
}

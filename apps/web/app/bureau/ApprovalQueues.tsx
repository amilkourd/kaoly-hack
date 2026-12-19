"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@heroui/react";
import { GlassPanel, IconCheck, IconEdit, Notice, PageGrid, SectionHeader, SiteBadge } from "@kaoly/ui";
import { db } from "./_lib/supabase";
import { friendlyError, showTests } from "./_lib/data";
import { canWrite, type DemoRole } from "./_lib/roles";

type Quote = { id: string; site: string; objet: string | null; montant_ht: number | null; date_demande: string | null; clients: { raison_sociale: string } | null };
type Draft = { id: string | null; site: string | null; raison_sociale: string | null; montant_ht: number | null; montant_ttc: number | null; lignes: unknown; created_at: string | null };

const eur = (v: number | null) => (v == null ? "—" : new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(v));
/** Oldest first; only the head of each queue is shown, the count is in the title. */
const VISIBLE = 3;
const site = (s: string | null) => (s === "lyon" ? "lyon" : "paris") as "paris" | "lyon";

function Actions(p: {
  id: string;
  amount: number | null;
  okLabel: string;
  busy: boolean;
  editing: { id: string; value: string } | null;
  setEditing: (e: { id: string; value: string } | null) => void;
  onOk: () => void;
  onCancel: () => void;
  onAmend: (amount: number) => void;
}) {
  const mine = p.editing?.id === p.id ? p.editing : null;
  if (mine) {
    const v = Number(mine.value.replace(",", "."));
    const valid = Number.isFinite(v) && v > 0;
    return (
      <>
        <label className="flex items-center gap-2">
          <span className="text-[15px] text-(--k-muted)">€ excl. tax</span>
          <input type="number" min="0" step="0.01" value={mine.value} autoFocus onChange={(e) => p.setEditing({ id: p.id, value: e.target.value })} className="w-28 rounded-full bg-(--k-text)/[0.06] px-3 py-1.5 tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-(--k-text)/40" />
        </label>
        <Button size="sm" isDisabled={p.busy || !valid} onPress={() => p.onAmend(Math.round(v * 100) / 100)}>{`Correct and ${p.okLabel.toLowerCase()}`}</Button>
        <Button size="sm" variant="ghost" isDisabled={p.busy} onPress={() => p.setEditing(null)}>Back</Button>
      </>
    );
  }
  return (
    <>
      <Button size="sm" isDisabled={p.busy} onPress={p.onOk}>{p.okLabel}</Button>
      <Button size="sm" variant="secondary" isDisabled={p.busy} onPress={() => p.setEditing({ id: p.id, value: p.amount != null ? String(p.amount) : "" })}>Edit amount</Button>
      <Button size="sm" variant="ghost" isDisabled={p.busy} onPress={p.onCancel}>Cancel</Button>
    </>
  );
}

/** Two one-click approval queues: quotes waiting to be sent, draft invoices prepared from field reports. */
export function ApprovalQueues({ role }: { role: DemoRole }) {
  const mine = (st: string | null) => role === "ceo" || st === (role === "bureau_lyon" ? "lyon" : "paris");
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; value: string } | null>(null);
  const shownAt = useRef(Date.now());

  const load = useCallback(async () => {
    let q = db().from("devis").select("id, site, objet, montant_ht, date_demande, clients(raison_sociale)").eq("statut", "a_envoyer");
    if (!showTests()) q = q.eq("est_test", false);
    // v_factures_brouillon excludes test rows; with ?tests=1 read draft invoices directly.
    const draftsQuery = showTests()
      ? db().from("factures").select("id, site, montant_ht, montant_ttc, lignes, created_at, clients(raison_sociale)").eq("statut", "brouillon").order("created_at", { ascending: true }).limit(100)
      : db().from("v_factures_brouillon").select("*").order("created_at", { ascending: true }).limit(100);
    const [qr, dr] = await Promise.all([q.order("date_demande", { ascending: true }).limit(100), draftsQuery]);
    if (qr.error || dr.error) {
      setError(friendlyError("Loading the approval queues", (qr.error ?? dr.error)!).message);
      return;
    }
    setQuotes(qr.data as unknown as Quote[]);
    setDrafts(((dr.data ?? []) as (Draft & { clients?: { raison_sociale: string } | null })[]).map((d) => ({ ...d, raison_sociale: d.raison_sociale ?? d.clients?.raison_sociale ?? null })));
    setError(null);
    shownAt.current = Date.now();
  }, []);

  useEffect(() => {
    void load();
    // A field report creates a draft invoice: refresh when one is written.
    const ch = db()
      .channel("bureau-approvals")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "rapports" }, () => void load())
      .subscribe();
    return () => {
      void db().removeChannel(ch);
    };
  }, [load]);

  const decide = async (type: "devis" | "facture", id: string, decision: "valide" | "modifie" | "rejete", label: string, amount?: number) => {
    setBusy(id);
    setDone(null);
    try {
      const { error: e } = await db().rpc("log_validation", {
        p_objet_type: type,
        p_objet_id: id,
        p_decision: decision,
        p_duree_sec: Math.round((Date.now() - shownAt.current) / 100) / 10,
        p_role: role,
        ...(decision === "modifie" && amount != null ? { p_apres: { montant_ht: amount } } : {}),
      });
      if (e) throw friendlyError("Saving the decision", e);
      setDone(label);
      setEditing(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const q = quotes?.filter((x) => mine(x.site)) ?? null;
  const d = drafts?.filter((x) => mine(x.site)) ?? null;
  const row = "flex flex-wrap items-center gap-3 border-t border-(--k-border) py-3 first:border-t-0 first:pt-0 last:pb-0";
  const more = (n: number) => (n > VISIBLE ? <Notice className="mt-3">{`${n - VISIBLE} more, oldest first.`}</Notice> : null);

  return (
    <PageGrid columns="2">
      <div className="flex flex-col gap-4">
        <SectionHeader icon={<IconEdit size={17} />} title="Quotes to send" hint={q ? String(q.length) : undefined} />
        <GlassPanel>
          {!q ? <Notice>Loading…</Notice> : q.length === 0 ? <Notice>No quote waiting.</Notice> : (
            <>
              <ul className="flex flex-col">
                {q.slice(0, VISIBLE).map((x) => (
                  <li key={x.id} className={row}>
                    <SiteBadge site={site(x.site)} compact />
                    <span className="min-w-0 flex-1 truncate text-[16px]">{x.clients?.raison_sociale ?? "Customer"}</span>
                    <span className="text-[16px] font-medium tabular-nums">{eur(x.montant_ht)}</span>
                    {canWrite(role, x.site) && (
                      <div className="flex w-full flex-wrap items-center gap-2">
                        <Actions
                          id={x.id}
                          amount={x.montant_ht}
                          okLabel="Send"
                          busy={busy !== null}
                          editing={editing}
                          setEditing={setEditing}
                          onOk={() => void decide("devis", x.id, "valide", `Quote for ${x.clients?.raison_sociale ?? "the customer"} sent`)}
                          onCancel={() => void decide("devis", x.id, "rejete", `Quote for ${x.clients?.raison_sociale ?? "the customer"} cancelled`)}
                          onAmend={(a) => void decide("devis", x.id, "modifie", `Quote for ${x.clients?.raison_sociale ?? "the customer"} corrected to ${eur(a)} and sent`, a)}
                        />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              {more(q.length)}
            </>
          )}
        </GlassPanel>
      </div>
      <div className="flex flex-col gap-4">
        <SectionHeader icon={<IconCheck size={17} />} title="Invoices to validate" hint={d ? String(d.length) : undefined} />
        <GlassPanel>
          {!d ? <Notice>Loading…</Notice> : d.length === 0 ? <Notice>No draft invoice. A technician&apos;s report prepares one here.</Notice> : (
            <>
              <ul className="flex flex-col">
                {d.slice(0, VISIBLE).map((x) => (
                  <li key={x.id} className={row}>
                    <SiteBadge site={site(x.site)} compact />
                    <span className="min-w-0 flex-1 truncate text-[16px]">{x.raison_sociale ?? "Customer"}</span>
                    <span className="text-[16px] font-medium tabular-nums">{eur(x.montant_ht)}</span>
                    {x.id && canWrite(role, x.site ?? "") && (
                      <div className="flex w-full flex-wrap items-center gap-2">
                        <Actions
                          id={x.id}
                          amount={x.montant_ht}
                          okLabel="Issue"
                          busy={busy !== null}
                          editing={editing}
                          setEditing={setEditing}
                          onOk={() => void decide("facture", x.id!, "valide", `Invoice for ${x.raison_sociale ?? "the customer"} issued`)}
                          onCancel={() => void decide("facture", x.id!, "rejete", `Draft invoice for ${x.raison_sociale ?? "the customer"} cancelled`)}
                          onAmend={(a) => void decide("facture", x.id!, "modifie", `Invoice for ${x.raison_sociale ?? "the customer"} corrected to ${eur(a)} and issued`, a)}
                        />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              {more(d.length)}
            </>
          )}
        </GlassPanel>
      </div>
      {done && <Notice>{done}.</Notice>}
      {error && <Notice tone="danger">{error}</Notice>}
    </PageGrid>
  );
}

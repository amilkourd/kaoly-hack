"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@heroui/react";
import { SiteBadge } from "@kaoly/ui";
import { db } from "./_lib/supabase";
import { friendlyError, showTests } from "./_lib/data";
import { canWrite, type DemoRole } from "./_lib/roles";

type Quote = { id: string; site: string; objet: string | null; montant_ht: number | null; date_demande: string | null; clients: { raison_sociale: string } | null };
type Draft = { id: string | null; site: string | null; raison_sociale: string | null; montant_ht: number | null; montant_ttc: number | null; lignes: unknown; created_at: string | null };

const eur = (v: number | null) => (v == null ? "—" : new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(v));
/** Oldest first; only the head of each queue is shown, the count is in the title. */
const VISIBLE = 6;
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
          <span>Amount excl. tax (€)</span>
          <input type="number" min="0" step="0.01" value={mine.value} autoFocus onChange={(e) => p.setEditing({ id: p.id, value: e.target.value })} className="w-28" />
        </label>
        <Button size="sm" isDisabled={p.busy || !valid} onPress={() => p.onAmend(Math.round(v * 100) / 100)}>{`Correct and ${p.okLabel.toLowerCase()}`}</Button>
        <Button size="sm" isDisabled={p.busy} onPress={() => p.setEditing(null)}>Back</Button>
      </>
    );
  }
  return (
    <>
      <Button size="sm" isDisabled={p.busy} onPress={p.onOk}>{p.okLabel}</Button>
      <Button size="sm" isDisabled={p.busy} onPress={() => p.setEditing({ id: p.id, value: p.amount != null ? String(p.amount) : "" })}>Edit amount</Button>
      <Button size="sm" isDisabled={p.busy} onPress={p.onCancel}>Cancel</Button>
    </>
  );
}

/** Two one-click approval queues: quotes waiting to be sent, draft invoices prepared from field reports. */
export function ApprovalQueues({ role }: { role: DemoRole }) {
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

  return (
    <section aria-label="Approvals" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-3">
        <h2>{`Quotes to send${quotes ? ` · ${quotes.length}` : ""}`}</h2>
        {!quotes ? <p>Loading…</p> : quotes.length === 0 ? <p>No quote waiting.</p> : (
          <ul className="flex flex-col gap-3">
            {quotes.slice(0, VISIBLE).map((q) => (
              <li key={q.id} className="flex flex-wrap items-center gap-3">
                <SiteBadge site={site(q.site)} compact />
                <span className="min-w-0 flex-1">{`${q.clients?.raison_sociale ?? "Customer"} · ${eur(q.montant_ht)}`}</span>
                {canWrite(role, q.site) && (
                  <Actions
                    id={q.id}
                    amount={q.montant_ht}
                    okLabel="Send"
                    busy={busy !== null}
                    editing={editing}
                    setEditing={setEditing}
                    onOk={() => void decide("devis", q.id, "valide", `Quote for ${q.clients?.raison_sociale ?? "the customer"} sent`)}
                    onCancel={() => void decide("devis", q.id, "rejete", `Quote for ${q.clients?.raison_sociale ?? "the customer"} cancelled`)}
                    onAmend={(a) => void decide("devis", q.id, "modifie", `Quote for ${q.clients?.raison_sociale ?? "the customer"} corrected to ${eur(a)} and sent`, a)}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="flex flex-col gap-3">
        <h2>{`Invoices to validate${drafts ? ` · ${drafts.length}` : ""}`}</h2>
        {!drafts ? <p>Loading…</p> : drafts.length === 0 ? <p>No draft invoice. A technician&apos;s report prepares one here.</p> : (
          <ul className="flex flex-col gap-3">
            {drafts.slice(0, VISIBLE).map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-3">
                <SiteBadge site={site(d.site)} compact />
                <span className="min-w-0 flex-1">{`${d.raison_sociale ?? "Customer"} · ${eur(d.montant_ht)}`}</span>
                {d.id && canWrite(role, d.site ?? "") && (
                  <Actions
                    id={d.id}
                    amount={d.montant_ht}
                    okLabel="Issue"
                    busy={busy !== null}
                    editing={editing}
                    setEditing={setEditing}
                    onOk={() => void decide("facture", d.id!, "valide", `Invoice for ${d.raison_sociale ?? "the customer"} issued`)}
                    onCancel={() => void decide("facture", d.id!, "rejete", `Draft invoice for ${d.raison_sociale ?? "the customer"} cancelled`)}
                    onAmend={(a) => void decide("facture", d.id!, "modifie", `Invoice for ${d.raison_sociale ?? "the customer"} corrected to ${eur(a)} and issued`, a)}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      {done && <p role="status">{`${done} · saved in validations.`}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

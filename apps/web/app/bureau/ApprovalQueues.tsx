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

/** Two one-click approval queues: quotes waiting to be sent, draft invoices prepared from field reports. */
export function ApprovalQueues({ role }: { role: DemoRole }) {
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [drafts, setDrafts] = useState<Draft[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const shownAt = useRef(Date.now());

  const load = useCallback(async () => {
    let q = db().from("devis").select("id, site, objet, montant_ht, date_demande, clients(raison_sociale)").eq("statut", "a_envoyer");
    if (!showTests()) q = q.eq("est_test", false);
    const [qr, dr] = await Promise.all([q.order("date_demande", { ascending: true }).limit(100), db().from("v_factures_brouillon").select("*").order("created_at", { ascending: true }).limit(100)]);
    if (qr.error || dr.error) {
      setError(friendlyError("Loading the approval queues", (qr.error ?? dr.error)!).message);
      return;
    }
    setQuotes(qr.data as unknown as Quote[]);
    setDrafts(dr.data as Draft[]);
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

  const decide = async (type: "devis" | "facture", id: string, decision: "valide" | "rejete", label: string) => {
    setBusy(id);
    setDone(null);
    try {
      const { error: e } = await db().rpc("log_validation", {
        p_objet_type: type,
        p_objet_id: id,
        p_decision: decision,
        p_duree_sec: Math.round((Date.now() - shownAt.current) / 100) / 10,
        p_role: role,
      });
      if (e) throw friendlyError("Saving the decision", e);
      setDone(label);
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
                  <>
                    <Button size="sm" isDisabled={busy !== null} onPress={() => void decide("devis", q.id, "valide", `Quote for ${q.clients?.raison_sociale ?? q.id} approved and sent`)}>Send</Button>
                    <Button size="sm" isDisabled={busy !== null} onPress={() => void decide("devis", q.id, "rejete", `Quote for ${q.clients?.raison_sociale ?? q.id} cancelled`)}>Cancel</Button>
                  </>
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
                  <>
                    <Button size="sm" isDisabled={busy !== null} onPress={() => void decide("facture", d.id!, "valide", `Invoice for ${d.raison_sociale ?? d.id} issued`)}>Issue</Button>
                    <Button size="sm" isDisabled={busy !== null} onPress={() => void decide("facture", d.id!, "rejete", `Draft invoice for ${d.raison_sociale ?? d.id} cancelled`)}>Cancel</Button>
                  </>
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

"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { db } from "../bureau/_lib/supabase";

/**
 * Appel en cours, visible sur tous les écrans du tableau de bord.
 * Source : la table `appels`, que l'agent vocal écrit pendant l'appel (ligne créée au décroché, transcription
 * poussée toutes les 1,5 s, client et intervention rattachés dès que la base les renvoie, `ended_at` au raccroché).
 * Lecture seule, par Supabase Realtime. Le numéro de l'appelant n'est jamais lu ni affiché.
 */
type Appel = {
  id: string;
  canal: string | null;
  started_at: string | null;
  created_at: string | null;
  ended_at: string | null;
  transcript: string | null;
  client_id: string | null;
  intervention_id: string | null;
  symptome: string | null;
  est_test: boolean | null;
};

const COLS = "id, canal, started_at, created_at, ended_at, transcript, client_id, intervention_id, symptome, est_test";
const STALE_MS = 4 * 60_000; // sans nouvelle de l'agent pendant 4 min, l'encart se retire
const LINGER_MS = 14_000; // l'encart reste 14 s après le raccroché

const pick = (r: Record<string, unknown>): Appel => ({
  id: String(r.id),
  canal: (r.canal as string) ?? null,
  started_at: (r.started_at as string) ?? null,
  created_at: (r.created_at as string) ?? null,
  ended_at: (r.ended_at as string) ?? null,
  transcript: (r.transcript as string) ?? null,
  client_id: (r.client_id as string) ?? null,
  intervention_id: (r.intervention_id as string) ?? null,
  symptome: (r.symptome as string) ?? null,
  est_test: (r.est_test as boolean) ?? null,
});

const lines = (t: string | null) =>
  (t ?? "")
    .split("\n")
    .map((l) => {
      const m = /^(Client|Agent)\s*:\s*(.+)$/.exec(l.trim());
      return m ? { who: m[1] === "Agent" ? ("kelvin" as const) : ("caller" as const), text: m[2] } : null;
    })
    .filter((x): x is { who: "kelvin" | "caller"; text: string } => !!x);

const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function LiveCall() {
  const path = usePathname() ?? "";
  const hidden = path.startsWith("/call") || path.startsWith("/design");
  const [call, setCall] = useState<Appel | null>(null);
  const [clientRow, setClientRow] = useState<{ id: string; name: string } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const lastSeen = useRef(0);
  const linger = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (hidden) return;
    let alive = true;
    const accept = (a: Appel) => {
      if (a.est_test) return;
      lastSeen.current = Date.now();
      if (linger.current) clearTimeout(linger.current);
      setCall((cur) => {
        // Un appel plus récent remplace l'ancien ; une mise à jour d'un autre appel déjà fini est ignorée.
        if (cur && cur.id !== a.id && a.ended_at) return cur;
        return a;
      });
      if (a.ended_at) linger.current = setTimeout(() => setCall((cur) => (cur?.id === a.id ? null : cur)), LINGER_MS);
    };

    void (async () => {
      try {
        const since = new Date(Date.now() - STALE_MS).toISOString();
        const { data } = await db()
          .from("appels")
          .select(COLS)
          .is("ended_at", null)
          .eq("est_test", false)
          .gte("created_at", since)
          .order("created_at", { ascending: false })
          .limit(1);
        if (alive && data?.[0]) accept(pick(data[0] as Record<string, unknown>));
      } catch {
        /* pas d'appel affiché si la lecture échoue */
      }
    })();

    const ch = db()
      .channel("live-call")
      .on("postgres_changes", { event: "*", schema: "public", table: "appels" }, (p) => {
        if (p.eventType === "DELETE") {
          const id = (p.old as { id?: string }).id;
          setCall((cur) => (cur && cur.id === id ? null : cur));
          return;
        }
        accept(pick(p.new as Record<string, unknown>));
      })
      .subscribe();

    const tick = setInterval(() => {
      setNow(Date.now());
      setCall((cur) => (cur && !cur.ended_at && Date.now() - lastSeen.current > STALE_MS ? null : cur));
    }, 1000);

    return () => {
      alive = false;
      clearInterval(tick);
      if (linger.current) clearTimeout(linger.current);
      void db().removeChannel(ch);
    };
  }, [hidden]);

  // Nom du client, dès que l'agent l'a retrouvé dans la base.
  const clientId = call?.client_id ?? null;
  useEffect(() => {
    if (!clientId) return;
    let alive = true;
    void (async () => {
      const { data } = await db().from("clients").select("enseigne, raison_sociale").eq("id", clientId).maybeSingle();
      const c = data as { enseigne?: string | null; raison_sociale?: string | null } | null;
      const name = c?.enseigne || c?.raison_sociale;
      if (alive && name) setClientRow({ id: clientId, name });
    })();
    return () => {
      alive = false;
    };
  }, [clientId]);

  if (hidden || !call) return null;

  // Le nom n'est affiché que s'il appartient bien à l'appel en cours.
  const client = clientRow && clientRow.id === call.client_id ? clientRow.name : null;
  const said = lines(call.transcript).slice(-2);
  const start = Date.parse(call.started_at ?? call.created_at ?? "") || now;
  const end = call.ended_at ? Date.parse(call.ended_at) : now;
  const ended = !!call.ended_at;
  const phone = call.canal === "telephone";

  return (
    <aside className="frost-livecall" aria-live="polite" aria-label={ended ? "Call ended" : "Live call"} data-ended={ended || undefined}>
      <header>
        <span className="frost-livecall-dot" aria-hidden="true" />
        <span className="frost-livecall-title">{ended ? "Call ended" : "Kelvin is on a call"}</span>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-label={phone ? "Phone" : "Browser"}>
          {phone ? (
            <path d="M6.6 3.5h2.7l1.5 4-2 1.4a12 12 0 0 0 6.3 6.3l1.4-2 4 1.5v2.7a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2Z" />
          ) : (
            <path d="M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3ZM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3" />
          )}
        </svg>
        <time>{clock(end - start)}</time>
      </header>

      {said.length > 0 && (
        <div className="frost-livecall-said">
          {said.map((l, i) => (
            <p key={`${said.length}-${i}-${l.text.length}`} data-who={l.who}>
              {l.text}
            </p>
          ))}
        </div>
      )}

      {(client || call.symptome || call.intervention_id) && (
        <footer>
          {client && <span className="frost-livecall-chip">{client}</span>}
          {call.symptome && <span className="frost-livecall-chip">{call.symptome}</span>}
          {call.intervention_id && (
            <a className="frost-livecall-chip" data-go href="/bureau">
              Request in the Console
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </a>
          )}
        </footer>
      )}
    </aside>
  );
}

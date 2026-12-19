"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { db } from "./supabase";
import { fetchDemoDay, fetchDetail, fetchOne, fetchQueue, fetchWorkingTechs, predictLive, type Detail, type QueueItem } from "./data";

const OPEN = new Set(["a_planifier", "planifiee", "en_cours", "en_attente_piece", "client_absent"]);
const isIncoming = (i: QueueItem) => i.cree_par !== "import" && OPEN.has(i.statut);

export type RealtimeState = { state: "connecting" | "live" | "lost"; lastUpdate: Date | null };
export type Prediction = { label: string; confidence: number; source: "stored" | "live"; runId?: string } | { error: string };

/** Queue (Kelvin/WhatsApp requests still open + the demo day plan), kept live with Supabase Realtime. */
export function useQueue() {
  const [day, setDay] = useState<string | null>(null);
  const [incoming, setIncoming] = useState<QueueItem[]>([]);
  const [planned, setPlanned] = useState<QueueItem[]>([]);
  const [techs, setTechs] = useState<Awaited<ReturnType<typeof fetchWorkingTechs>>>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [rt, setRt] = useState<RealtimeState>({ state: "connecting", lastUpdate: null });
  const [liveIds, setLiveIds] = useState<Set<string>>(new Set());
  const dayRef = useRef<string | null>(null);

  const place = useCallback((row: QueueItem) => {
    setIncoming((xs) => {
      const rest = xs.filter((x) => x.id !== row.id);
      if (!isIncoming(row)) return rest;
      const had = xs.some((x) => x.id === row.id);
      return had ? xs.map((x) => (x.id === row.id ? row : x)) : [row, ...rest];
    });
    setPlanned((xs) => {
      const rest = xs.filter((x) => x.id !== row.id);
      if (row.date_prevue !== dayRef.current) return rest;
      const had = xs.some((x) => x.id === row.id);
      return had ? xs.map((x) => (x.id === row.id ? row : x)) : [...rest, row].sort((a, b) => (a.creneau ?? "").localeCompare(b.creneau ?? ""));
    });
  }, []);

  const refreshOne = useCallback(async (id: string) => {
    const row = await fetchOne(id).catch(() => null);
    if (row) place(row);
    else {
      // Deleted, or a test row hidden by the est_test filter.
      setIncoming((xs) => xs.filter((x) => x.id !== id));
      setPlanned((xs) => xs.filter((x) => x.id !== id));
    }
  }, [place]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const d = await fetchDemoDay();
        dayRef.current = d;
        const [q, t] = await Promise.all([fetchQueue(d), fetchWorkingTechs(d)]);
        if (cancelled) return;
        setDay(d);
        setIncoming(q.incoming);
        setPlanned(q.planned);
        setTechs(t);
        setRt((r) => ({ ...r, lastUpdate: new Date() }));
      } catch (e) {
        if (!cancelled) setLoadError(e instanceof Error ? e.message : String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const ch = db()
      .channel("bureau-interventions")
      .on("postgres_changes", { event: "*", schema: "public", table: "interventions" }, (payload) => {
        setRt({ state: "live", lastUpdate: new Date() });
        if (payload.eventType === "DELETE") {
          const id = (payload.old as { id?: string }).id;
          if (id) {
            setIncoming((xs) => xs.filter((x) => x.id !== id));
            setPlanned((xs) => xs.filter((x) => x.id !== id));
          }
          return;
        }
        const n = payload.new as { id: string; cree_par?: string };
        if (payload.eventType === "INSERT" && n.cree_par && n.cree_par !== "import") {
          setLiveIds((s) => new Set(s).add(n.id));
          // "Live" highlight lasts 10 s after a real INSERT event (design note), then clears.
          timers.push(setTimeout(() => setLiveIds((s) => { const c = new Set(s); c.delete(n.id); return c; }), 10_000));
        }
        void refreshOne(n.id);
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") setRt((r) => ({ state: "live", lastUpdate: r.lastUpdate ?? new Date() }));
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") setRt((r) => ({ ...r, state: "lost" }));
      });
    return () => {
      timers.forEach(clearTimeout);
      void db().removeChannel(ch);
    };
  }, [refreshOne]);

  return { day, incoming, planned, techs, loading, loadError, rt, liveIds, refreshOne };
}

/** Diagnostic for open requests: stored prediction if Kelvin saved one, else a live call to /api/predict. */
export function usePredictions(items: QueueItem[]) {
  const [live, setPreds] = useState<Record<string, Prediction>>({});
  const asked = useRef<Set<string>>(new Set());
  useEffect(() => {
    for (const i of items) {
      if (i.panne_predite || !i.symptome || asked.current.has(i.id)) continue;
      asked.current.add(i.id);
      predictLive(i.symptome, i.equipements?.type)
        .then((r) => setPreds((p) => ({ ...p, [i.id]: { label: r.label, confidence: r.confidence, source: "live", runId: r.modelRunId } })))
        .catch((e) => setPreds((p) => ({ ...p, [i.id]: { error: e instanceof Error ? e.message : String(e) } })));
    }
  }, [items]);
  return useCallback(
    (i: QueueItem): Prediction | null =>
      i.panne_predite ? { label: i.panne_predite, confidence: Number(i.confiance ?? 0), source: "stored" } : (live[i.id] ?? null),
    [live],
  );
}

/** Everything attached to one intervention, refreshed on related Realtime events. */
export function useDetail(id: string | null) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const idRef = useRef(id);
  idRef.current = id;

  const load = useCallback(async () => {
    const cur = idRef.current;
    if (!cur) return;
    try {
      const d = await fetchDetail(cur);
      if (idRef.current === cur) {
        setDetail(d);
        setError(null);
      }
    } catch (e) {
      if (idRef.current === cur) setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useEffect(() => {
    setDetail(null);
    setError(null);
    void load();
  }, [id, load]);

  useEffect(() => {
    const related = (row: Record<string, unknown> | null | undefined) =>
      !!row && (row.objet_id === idRef.current || row.intervention_id === idRef.current);
    const ch = db().channel("bureau-detail");
    for (const table of ["agent_actions", "validations", "appels", "messages", "rapports", "medias"]) {
      ch.on("postgres_changes", { event: "*", schema: "public", table }, (payload) => {
        if (related(payload.new as Record<string, unknown>) || related(payload.old as Record<string, unknown>)) void load();
      });
    }
    ch.subscribe();
    return () => {
      void db().removeChannel(ch);
    };
  }, [load]);

  return { detail, error, reload: load };
}

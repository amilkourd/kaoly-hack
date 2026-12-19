"use client";

// Bouton « Appeler l'agent » : room LiveKit neuve, micro du navigateur, agent vocal Brévane (services/voice-agent).
// Tout ce qui s'affiche vient de LiveKit (état de l'agent, transcription) ou de la base (intervention relue dans Supabase).
import { useCallback, useEffect, useRef, useState } from "react";
import { type Participant, Room, RoomEvent, Track, type RemoteTrack } from "livekit-client";
import { getSupabase } from "@kaoly/shared";

type Phase = "idle" | "connecting" | "waiting_agent" | "in_call" | "ended" | "error";
type Line = { id: string; who: "agent" | "client" | "action"; text: string; final: boolean };
type InterventionRow = {
  id: string; site: string; statut: string; priorite: string | null; panne_predite: string | null;
  confiance: number | null; date_prevue: string | null; creneau: string | null; symptome: string | null;
  proposition: { technicien_nom?: string; date?: string; creneau?: string } | null;
};

const AGENT_STATE: Record<string, string> = {
  initializing: "Kelvin is getting ready",
  listening: "Kelvin is listening",
  thinking: "Kelvin is thinking",
  speaking: "Kelvin is speaking",
};

const STATUS_EN: Record<string, string> = {
  a_planifier: "Awaiting office validation",
  planifiee: "Scheduled by the office",
  en_cours: "In progress",
  terminee: "Done",
  annulee: "Cancelled",
};

// Thème : uniquement des variables CSS (HeroUI / packages/ui), surchargeables par le thème clair.
const V = {
  bg: "var(--call-bg, var(--background))",
  panel: "var(--call-panel, var(--surface, var(--background-secondary)))",
  fg: "var(--call-fg, var(--foreground))",
  muted: "var(--call-muted, var(--muted))",
  border: "var(--call-border, var(--border))",
  accent: "var(--call-accent, var(--accent))",
  accentFg: "var(--call-accent-fg, var(--accent-foreground))",
  action: "var(--call-action, var(--success))",
  danger: "var(--call-danger, var(--danger))",
  dangerFg: "var(--call-danger-fg, var(--danger-foreground))",
  warning: "var(--call-warning, var(--warning))",
} as const;

const micError = (e: unknown) => {
  const name = e instanceof Error ? e.name : "";
  if (name === "NotAllowedError" || name === "SecurityError")
    return "Microphone access was denied. Allow the microphone for this site, then call again.";
  if (name === "NotFoundError") return "No microphone found on this device.";
  return e instanceof Error ? e.message : String(e);
};

export default function CallClient({ configured }: { configured: boolean }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [agentState, setAgentState] = useState<string | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [interventionId, setInterventionId] = useState<string | null>(null);
  const [proposal, setProposal] = useState<{ technicien: string; date: string; creneau: string } | null>(null);
  const [intervention, setIntervention] = useState<InterventionRow | null>(null);
  const [muted, setMuted] = useState(false);
  const roomRef = useRef<Room | null>(null);
  const audioRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const seenActions = useRef<Set<string>>(new Set());

  const pushAction = useCallback((key: string, text: string) => {
    if (seenActions.current.has(key)) return;
    seenActions.current.add(key);
    setLines((prev) => [...prev, { id: `action-${key}`, who: "action", text, final: true }]);
  }, []);

  // Attributs posés par l'agent (services/voice-agent) quand un outil a réussi côté base.
  const readAgentAttributes = useCallback(
    (p: Participant) => {
      const a = p.attributes ?? {};
      if (a["lk.agent.state"]) setAgentState(a["lk.agent.state"]);
      try {
        if (a["brevane.client"]) {
          const c = JSON.parse(a["brevane.client"]);
          pushAction(`client-${c.client_id}`, `Customer found · ${c.nom}${c.ville ? `, ${c.ville}` : ""}`);
        }
        if (a["brevane.intervention"]) {
          const it = JSON.parse(a["brevane.intervention"]);
          setInterventionId(it.intervention_id);
          pushAction(
            `it-${it.intervention_id}`,
            `Service request created · ${it.intervention_id} · ${it.priorite}${it.panne_predite ? ` · possible cause ${it.panne_predite}` : ""}`,
          );
        }
        if (a["brevane.proposition"]) {
          const pl = JSON.parse(a["brevane.proposition"]);
          setInterventionId(pl.intervention_id);
          setProposal({ technicien: pl.technicien, date: pl.date, creneau: pl.creneau });
          pushAction(`pl-${pl.intervention_id}-${pl.date}-${pl.creneau}`, `Slot proposed · ${pl.date} · ${pl.creneau} · office will confirm`);
        }
      } catch {
        /* attribut mal formé : ignoré */
      }
    },
    [pushAction],
  );

  // Relit l'intervention dans la base (preuve qu'elle existe), puis la suit en direct.
  useEffect(() => {
    if (!interventionId) return;
    const sb = getSupabase();
    let alive = true;
    const load = async () => {
      const { data } = await sb
        .from("interventions")
        .select("id,site,statut,priorite,panne_predite,confiance,date_prevue,creneau,symptome,proposition")
        .eq("id", interventionId)
        .maybeSingle();
      if (alive && data) setIntervention(data as InterventionRow);
    };
    void load();
    const ch = sb
      .channel(`call-${interventionId}`)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "interventions", filter: `id=eq.${interventionId}` }, () => void load())
      .subscribe();
    return () => {
      alive = false;
      void sb.removeChannel(ch);
    };
  }, [interventionId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [lines]);

  useEffect(() => () => void roomRef.current?.disconnect(), []);

  const start = useCallback(async () => {
    setError(null);
    setLines([]);
    seenActions.current = new Set();
    setInterventionId(null);
    setProposal(null);
    setIntervention(null);
    setAgentState(null);
    setMuted(false);
    setPhase("connecting");
    try {
      const res = await fetch("/call/token", { method: "POST" });
      const body = await res.json();
      if (!res.ok) throw new Error(res.status === 503 ? "The voice service is not available on this deployment." : (body.error ?? `Token refused (${res.status})`));

      const room = new Room({ adaptiveStream: true, dynacast: true });
      roomRef.current = room;

      room.on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
        if (track.kind === Track.Kind.Audio) audioRef.current?.appendChild(track.attach());
      });
      room.on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => track.detach().forEach((el) => el.remove()));
      room.on(RoomEvent.ParticipantConnected, (p) => {
        if (p.isAgent) setPhase("in_call");
        readAgentAttributes(p);
      });
      room.on(RoomEvent.ParticipantAttributesChanged, (_changed, p) => {
        if (p.isAgent) readAgentAttributes(p);
      });
      room.on(RoomEvent.Disconnected, () => {
        setPhase((ph) => (ph === "error" ? ph : "ended"));
        setAgentState(null);
      });
      room.registerTextStreamHandler("lk.transcription", async (reader, info) => {
        const segId = reader.info.attributes?.["lk.segment_id"] ?? reader.info.id;
        const who: Line["who"] = info.identity === room.localParticipant.identity ? "client" : "agent";
        let text = "";
        for await (const delta of reader) {
          text += delta;
          const final = reader.info.attributes?.["lk.transcription_final"] === "true";
          setLines((prev) => {
            const i = prev.findIndex((l) => l.id === segId);
            const line = { id: segId, who, text, final };
            if (i === -1) return [...prev, line];
            const next = prev.slice();
            next[i] = line;
            return next;
          });
        }
      });

      await room.connect(body.serverUrl, body.participantToken);
      try {
        // Le micro n'est demandé qu'ici, après le clic.
        await room.localParticipant.setMicrophoneEnabled(true);
      } catch (e) {
        throw new Error(micError(e));
      }
      await room.startAudio();
      const agent = [...room.remoteParticipants.values()].find((p) => p.isAgent);
      if (agent) {
        readAgentAttributes(agent);
        setPhase("in_call");
      } else setPhase("waiting_agent");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setPhase("error");
      await roomRef.current?.disconnect();
    }
  }, [readAgentAttributes]);

  const hangUp = useCallback(async () => {
    await roomRef.current?.disconnect();
    setPhase("ended");
  }, []);

  const toggleMute = useCallback(async () => {
    const room = roomRef.current;
    if (!room) return;
    await room.localParticipant.setMicrophoneEnabled(muted);
    setMuted(!muted);
  }, [muted]);

  const live = phase === "connecting" || phase === "waiting_agent" || phase === "in_call";
  const statusText =
    phase === "connecting" ? "Connecting…"
    : phase === "waiting_agent" ? "Connected · waiting for Kelvin to join…"
    : phase === "in_call" ? (AGENT_STATE[agentState ?? ""] ?? "On the line")
    : phase === "ended" ? "Call ended"
    : phase === "error" ? "Call failed"
    : "Ready";

  return (
    <main className="min-h-screen" style={{ background: V.bg, color: V.fg }}>
      <div className="mx-auto grid max-w-6xl gap-6 px-6 py-10 lg:grid-cols-[minmax(0,380px)_1fr]">
        {/* Panneau d'appel */}
        <section className="flex flex-col items-center gap-6 rounded-3xl border p-8 text-center" style={{ background: V.panel, borderColor: V.border }}>
          <div className="flex flex-col gap-1">
            <p className="text-xs uppercase tracking-[0.2em]" style={{ color: V.muted }}>Frost · service line</p>
            <h1 className="text-3xl font-semibold">Call Kelvin</h1>
            <p className="text-sm" style={{ color: V.muted }}>Kelvin is Frost&apos;s AI assistant. Describe an equipment problem as a customer would, in English or French.</p>
          </div>

          {!configured ? (
            <p className="rounded-xl border p-4 text-sm" style={{ borderColor: V.warning, color: V.warning }}>
              The voice service is not configured on this deployment yet (LiveKit credentials missing), so calls are unavailable here.
            </p>
          ) : (
            <>
              <button
                onClick={live ? hangUp : start}
                aria-label={live ? "Hang up" : "Call Kelvin"}
                className="flex h-40 w-40 items-center justify-center rounded-full text-lg font-semibold shadow-lg transition-transform hover:scale-105 focus-visible:outline-4"
                style={live ? { background: V.danger, color: V.dangerFg } : { background: V.accent, color: V.accentFg }}
              >
                {live ? "Hang up" : phase === "ended" || phase === "error" ? "Call again" : "Call Kelvin"}
              </button>
              <p className="text-sm" aria-live="polite" style={{ color: V.muted }}>{statusText}</p>
              {phase === "in_call" && (
                <button onClick={toggleMute} className="rounded-full border px-4 py-2 text-sm" style={{ borderColor: V.border }}>
                  {muted ? "Unmute microphone" : "Mute microphone"}
                </button>
              )}
              {error && <p className="text-sm" style={{ color: V.danger }}>{error}</p>}
              <p className="text-xs" style={{ color: V.muted }}>
                Your microphone is requested only when you start the call. Try: “Our display fridge at Pausa Café, 30 cours Lafayette in Lyon, won’t go below 8 °C.”
              </p>
            </>
          )}
        </section>

        {/* Transcription + actions + fil de l'intervention */}
        <section className="flex min-h-[420px] flex-col gap-4">
          <div ref={scrollRef} className="flex max-h-[60vh] flex-1 flex-col gap-3 overflow-y-auto rounded-3xl border p-6" style={{ background: V.panel, borderColor: V.border }}>
            <p className="text-xs uppercase tracking-[0.2em]" style={{ color: V.muted }}>Live transcript</p>
            {lines.length === 0 && <p className="text-sm" style={{ color: V.muted }}>The conversation and Kelvin&apos;s actions will appear here.</p>}
            {lines.map((l) =>
              l.who === "action" ? (
                <p key={l.id} className="border-l-2 pl-3 text-sm font-medium" style={{ borderColor: V.action, color: V.action }}>{l.text}</p>
              ) : (
                <p key={l.id} className="text-sm leading-relaxed" style={{ opacity: l.final || l.who === "agent" ? 1 : 0.7 }}>
                  <span className="mr-2 text-xs uppercase tracking-wide" style={{ color: V.muted }}>{l.who === "agent" ? "Kelvin" : "You"}</span>
                  {l.text}
                </p>
              ),
            )}
          </div>

          {(intervention || interventionId) && (
            <div className="grid gap-2 rounded-3xl border p-6 text-sm" style={{ background: V.panel, borderColor: V.border }}>
              <p className="text-xs uppercase tracking-[0.2em]" style={{ color: V.muted }}>Service request · read back from the database</p>
              {!intervention ? (
                <p style={{ color: V.muted }}>{interventionId} · loading…</p>
              ) : (
                <>
                  <p className="text-base font-semibold">
                    {intervention.id} · {intervention.site === "paris" ? "Paris team" : "Lyon team"} · {intervention.priorite ?? "—"}
                  </p>
                  {intervention.symptome && <p><span style={{ color: V.muted }}>Customer report · </span>{intervention.symptome}</p>}
                  {intervention.panne_predite && (
                    <p>
                      <span style={{ color: V.muted }}>Possible cause · </span>
                      {intervention.panne_predite}
                      {intervention.confiance != null ? ` (diagnostic model, ${Math.round(Number(intervention.confiance) * 100)}% confidence)` : ""}
                    </p>
                  )}
                  <p><span style={{ color: V.muted }}>Status · </span>{STATUS_EN[intervention.statut] ?? intervention.statut}</p>
                  {intervention.date_prevue ? (
                    <p><span style={{ color: V.muted }}>Scheduled · </span>{intervention.date_prevue} · {intervention.creneau}</p>
                  ) : intervention.proposition?.date || proposal ? (
                    <p>
                      <span style={{ color: V.muted }}>Proposed slot · </span>
                      {intervention.proposition?.date ?? proposal?.date} · {intervention.proposition?.creneau ?? proposal?.creneau} ·{" "}
                      {(intervention.proposition?.technicien_nom ?? proposal?.technicien ?? "").split(" ")[0]} · the office will confirm
                    </p>
                  ) : null}
                </>
              )}
            </div>
          )}
          <p className="text-xs" style={{ color: V.muted }}>
            Brévane customers and data are fictional case data. Kelvin never quotes prices. Calls are transcribed and stored.
          </p>
        </section>
      </div>
      <div ref={audioRef} className="hidden" />
    </main>
  );
}

"use client";

// Bouton « Appeler l'agent » : room LiveKit neuve, micro du navigateur, agent vocal Brévane (services/voice-agent).
// Tout ce qui s'affiche vient de LiveKit (état de l'agent, transcription) ou de la base (intervention relue dans Supabase).
import { useCallback, useEffect, useRef, useState } from "react";
import { type Participant, Room, RoomEvent, Track, type RemoteTrack } from "livekit-client";
import { getSupabase } from "@kaoly/shared";
import { IconCall, IconClose } from "@kaoly/ui";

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
  glass: "var(--k-glass-strong)",
  fg: "var(--k-text)",
  muted: "var(--k-muted)",
  border: "var(--k-border)",
  disc: "var(--k-disc)",
  discFg: "var(--k-night-text)",
  action: "var(--k-accent-ink)",
  danger: "var(--k-danger)",
  shadow: "var(--k-shadow)",
} as const;
const PHONE = "+1 201 875 1724";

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
    phase === "connecting" ? "Connecting"
    : phase === "waiting_agent" ? "Waiting"
    : phase === "in_call" ? ({ initializing: "Joining", listening: "Listening", thinking: "Thinking", speaking: "Speaking" }[agentState ?? ""] ?? "Live")
    : phase === "ended" ? "Ended"
    : phase === "error" ? "Failed"
    : "";

  return (
    <main className="min-h-screen font-normal" style={{ color: V.fg }}>
      <div className="mx-auto grid max-w-5xl gap-6 px-6 py-12 lg:grid-cols-[minmax(0,340px)_1fr]">
        <section
          className="flex flex-col items-center gap-5 rounded-[32px] p-10 text-center"
          style={{ background: V.glass, boxShadow: V.shadow }}
        >
          <h1 className="font-normal">Kelvin</h1>
          {!configured ? (
            <p className="text-sm" style={{ color: V.muted }}>Unavailable</p>
          ) : (
            <>
              <button
                onClick={live ? hangUp : start}
                aria-label={live ? "Hang up" : "Call Kelvin"}
                className="flex h-36 w-36 items-center justify-center rounded-full transition-transform hover:scale-105 focus-visible:outline-4"
                style={{ background: live ? V.danger : V.disc, color: V.discFg }}
              >
                {live ? <IconClose size={44} /> : <IconCall size={44} />}
              </button>
              <p className="h-5 text-sm" aria-live="polite" style={{ color: V.muted }}>{statusText}</p>
              {error && <p className="text-sm" style={{ color: V.danger }}>{error}</p>}
            </>
          )}
          <p className="text-lg tabular-nums" aria-label="Phone">{PHONE}</p>
        </section>

        <section className="flex flex-col gap-4">
          {lines.length > 0 && (
            <div
              ref={scrollRef}
              className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto rounded-[32px] p-6"
              style={{ background: V.glass, boxShadow: V.shadow }}
            >
              {lines.map((l) =>
                l.who === "action" ? (
                  <p key={l.id} className="border-l-2 pl-3 text-sm" style={{ borderColor: V.action, color: V.action }}>{l.text}</p>
                ) : (
                  <p key={l.id} className="text-sm leading-relaxed" style={{ opacity: l.final || l.who === "agent" ? 1 : 0.7 }}>
                    <span className="mr-2 text-xs" style={{ color: V.muted }}>{l.who === "agent" ? "Kelvin" : "You"}</span>
                    {l.text}
                  </p>
                ),
              )}
            </div>
          )}

          {intervention && (
            <div className="grid gap-1 rounded-[32px] p-6 text-sm" style={{ background: V.glass, boxShadow: V.shadow }}>
              <p className="text-base">
                {intervention.id} · {intervention.site === "paris" ? "Paris" : "Lyon"} · {intervention.priorite ?? "—"}
              </p>
              {intervention.panne_predite && (
                <p style={{ color: V.muted }}>
                  {intervention.panne_predite}
                  {intervention.confiance != null ? ` · ${Math.round(Number(intervention.confiance) * 100)}%` : ""}
                </p>
              )}
              <p style={{ color: V.muted }}>{STATUS_EN[intervention.statut] ?? intervention.statut}</p>
              {intervention.date_prevue ? (
                <p>{intervention.date_prevue} · {intervention.creneau}</p>
              ) : intervention.proposition?.date || proposal ? (
                <p>
                  {intervention.proposition?.date ?? proposal?.date} · {intervention.proposition?.creneau ?? proposal?.creneau} · proposed
                </p>
              ) : null}
            </div>
          )}
        </section>
      </div>
      <div ref={audioRef} className="hidden" />
    </main>
  );
}

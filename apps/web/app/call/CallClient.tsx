"use client";

// Bouton « Appeler l'agent » : room LiveKit neuve, micro du navigateur, agent vocal Brévane (services/voice-agent).
// Tout ce qui s'affiche vient de LiveKit (état de l'agent, transcription) ou de la base (intervention relue dans Supabase).
import { useCallback, useEffect, useRef, useState } from "react";
import { type Participant, Room, RoomEvent, Track, type RemoteTrack } from "livekit-client";
import { getSupabase } from "@kaoly/shared";

type Phase = "idle" | "connecting" | "waiting_agent" | "in_call" | "ended" | "error";
type Line = { id: string; who: "agent" | "client"; text: string; final: boolean };
type InterventionRow = {
  id: string; site: string; statut: string; priorite: string | null; panne_predite: string | null;
  confiance: number | null; date_prevue: string | null; creneau: string | null; symptome: string | null;
};

const AGENT_STATE_FR: Record<string, string> = {
  initializing: "L'agent se prépare",
  listening: "L'agent vous écoute",
  thinking: "L'agent réfléchit",
  speaking: "L'agent parle",
};

export default function CallClient({ configured }: { configured: boolean }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [agentState, setAgentState] = useState<string | null>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [client, setClient] = useState<{ nom: string; ville: string | null } | null>(null);
  const [interventionId, setInterventionId] = useState<string | null>(null);
  const [intervention, setIntervention] = useState<InterventionRow | null>(null);
  const [muted, setMuted] = useState(false);
  const roomRef = useRef<Room | null>(null);
  const audioRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const readAgentAttributes = useCallback((p: Participant) => {
    const a = p.attributes ?? {};
    if (a["lk.agent.state"]) setAgentState(a["lk.agent.state"]);
    try {
      if (a["brevane.client"]) setClient(JSON.parse(a["brevane.client"]));
      if (a["brevane.intervention"]) setInterventionId(JSON.parse(a["brevane.intervention"]).intervention_id);
      if (a["brevane.planifiee"]) setInterventionId(JSON.parse(a["brevane.planifiee"]).intervention_id);
    } catch {
      /* attribut mal formé : ignoré */
    }
  }, []);

  // Relit l'intervention dans la base (preuve qu'elle existe), et la suit en direct.
  useEffect(() => {
    if (!interventionId) return;
    const sb = getSupabase();
    let alive = true;
    const load = async () => {
      const { data } = await sb
        .from("interventions")
        .select("id,site,statut,priorite,panne_predite,confiance,date_prevue,creneau,symptome")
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
    setClient(null);
    setInterventionId(null);
    setIntervention(null);
    setAgentState(null);
    setPhase("connecting");
    try {
      const res = await fetch("/call/token", { method: "POST" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? `Jeton refusé (${res.status})`);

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
      await room.localParticipant.setMicrophoneEnabled(true);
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

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100">
      <div className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-12">
        <header className="flex flex-col gap-2">
          <p className="text-sm uppercase tracking-widest text-neutral-500">Brévane · accueil dépannage</p>
          <h1 className="text-3xl font-semibold">Appeler l&apos;agent</h1>
          <p className="text-neutral-400">
            Décrivez une panne comme un client Brévane (Paris ou Lyon) : l&apos;agent retrouve le client, propose un
            diagnostic, crée l&apos;intervention et réserve un créneau. Votre micro est utilisé pendant l&apos;appel.
          </p>
          <p className="text-sm text-neutral-500">
            Exemple : « Bonjour, ici Pausa Café à Lyon 5e, notre vitrine réfrigérée ne descend plus en dessous de 8 degrés. »
          </p>
        </header>

        {!configured ? (
          <div className="rounded-xl border border-amber-700/50 bg-amber-950/30 p-5 text-amber-200">
            L&apos;agent vocal n&apos;est pas encore branché sur ce déploiement (identifiants LiveKit absents). Le bouton
            d&apos;appel apparaîtra ici dès qu&apos;ils seront configurés.
          </div>
        ) : (
          <section className="flex flex-col items-start gap-4">
            <div className="flex flex-wrap items-center gap-3">
              {!live ? (
                <button
                  onClick={start}
                  className="rounded-full bg-emerald-500 px-6 py-3 font-medium text-neutral-950 transition hover:bg-emerald-400"
                >
                  {phase === "ended" || phase === "error" ? "Rappeler l'agent" : "Appeler l'agent"}
                </button>
              ) : (
                <>
                  <button
                    onClick={hangUp}
                    className="rounded-full bg-red-500 px-6 py-3 font-medium text-neutral-950 transition hover:bg-red-400"
                  >
                    Raccrocher
                  </button>
                  <button
                    onClick={toggleMute}
                    disabled={phase !== "in_call"}
                    className="rounded-full border border-neutral-700 px-5 py-3 text-neutral-200 transition hover:bg-neutral-800 disabled:opacity-40"
                  >
                    {muted ? "Réactiver le micro" : "Couper le micro"}
                  </button>
                </>
              )}
              <span className="text-sm text-neutral-400" aria-live="polite">
                {phase === "connecting" && "Connexion…"}
                {phase === "waiting_agent" && "Connecté, en attente de l'agent…"}
                {phase === "in_call" && (AGENT_STATE_FR[agentState ?? ""] ?? "En ligne")}
                {phase === "ended" && "Appel terminé"}
              </span>
            </div>
            {error && <p className="text-sm text-red-400">Erreur : {error}</p>}
          </section>
        )}

        {(client || intervention || interventionId) && (
          <section className="grid gap-3 rounded-xl border border-neutral-800 bg-neutral-900 p-5 text-sm">
            {client && (
              <p>
                <span className="text-neutral-500">Client identifié : </span>
                {client.nom}
                {client.ville ? ` · ${client.ville}` : ""}
              </p>
            )}
            {interventionId && !intervention && <p className="text-neutral-400">Intervention {interventionId} : lecture en base…</p>}
            {intervention && (
              <div className="grid gap-1">
                <p className="font-medium text-emerald-400">
                  Intervention {intervention.id} enregistrée en base ({intervention.site === "paris" ? "Paris" : "Lyon"})
                </p>
                <p>
                  <span className="text-neutral-500">Statut : </span>
                  {intervention.statut}
                  {intervention.priorite ? ` · ${intervention.priorite}` : ""}
                </p>
                {intervention.panne_predite && (
                  <p>
                    <span className="text-neutral-500">Panne prédite : </span>
                    {intervention.panne_predite}
                    {intervention.confiance != null ? ` (confiance ${Math.round(Number(intervention.confiance) * 100)} %)` : ""}
                  </p>
                )}
                {intervention.date_prevue && (
                  <p>
                    <span className="text-neutral-500">Créneau : </span>
                    {intervention.date_prevue} · {intervention.creneau}
                  </p>
                )}
              </div>
            )}
          </section>
        )}

        {lines.length > 0 && (
          <section ref={scrollRef} className="flex max-h-[50vh] flex-col gap-3 overflow-y-auto rounded-xl border border-neutral-800 p-5">
            {lines.map((l) => (
              <p key={l.id} className={l.who === "agent" ? "text-neutral-100" : "text-sky-300"}>
                <span className="mr-2 text-xs uppercase tracking-wide text-neutral-500">{l.who === "agent" ? "Agent" : "Vous"}</span>
                {l.text}
              </p>
            ))}
          </section>
        )}

        <p className="text-xs text-neutral-600">
          Clients et données du cas Brévane : fictifs. L&apos;agent ne donne aucun tarif. Transcription enregistrée dans la table
          des appels.
        </p>
        <div ref={audioRef} className="hidden" />
      </div>
    </main>
  );
}

"use client";
import { useEffect, useState } from "react";
import { CameraCaptureButton, ContextChips, StatCounters, UploadRow, VoiceNoteButton } from "@kaoly/ui";
import { MockBanner } from "../_components/MockBanner";
import { Zone } from "../_components/Zone";
import { FAKE_CONTEXT, FAKE_TODAY_JOBS } from "../_fixtures/fake-data";

export default function TerrainMock() {
  const [job, setJob] = useState(FAKE_TODAY_JOBS[0].id);
  const [rec, setRec] = useState(false);
  const [recStart, setRecStart] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [hasVideo, setHasVideo] = useState(false);
  const [dictating, setDictating] = useState(false);
  const [sent, setSent] = useState(false);

  // chrono de l'enregistrement de maquette (mesure réelle du temps écoulé)
  useEffect(() => {
    if (!rec || recStart === null) return;
    let raf = 0;
    const tick = () => { setElapsed((Date.now() - recStart) / 1000); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [rec, recStart]);

  return (
    <div className="min-h-screen">
      <MockBanner refs="R4 carte média + pastille + carrousel, R6 trame + barre pilule + compteurs, R7 envoi" />
      <div className="flex flex-wrap items-start justify-center gap-10 p-8">
        {/* téléphone */}
        <div className="relative h-[780px] w-[380px] overflow-hidden rounded-[56px] border-8 border-(--k-surface3) bg-(--k-bg) shadow-2xl">
          <div className="flex h-full flex-col gap-3 px-4 pt-10 pb-5">
            <StatCounters items={[{ label: "interventions", value: 3 }, { label: "vidéos", value: 1 }, { label: "rapports", value: 1 }]} />
            <div className="flex gap-2 overflow-x-auto pb-1">
              {FAKE_TODAY_JOBS.map((j) => (
                <button key={j.id} type="button" onClick={() => { setJob(j.id); setHasVideo(false); setSent(false); }} className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] ${job === j.id ? "bg-(--k-text) text-(--k-bg)" : "bg-(--k-surface3) text-(--k-muted)"}`}>
                  {j.label.split(" · ").slice(0, 2).join(" · ")}
                </button>
              ))}
            </div>
            <div className="relative flex-1 overflow-hidden rounded-(--k-radius-card) bg-(--k-surface2)" style={{ backgroundImage: "radial-gradient(circle at 1px 1px, var(--k-border-strong) 1px, transparent 1.6px)", backgroundSize: "5px 5px" }}>
              <div className="absolute top-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-xl bg-(--k-bg)/75 px-3 py-1.5 backdrop-blur-md">
                <span className="font-mono text-lg">−8 °C</span>
                <span className="text-[10px] leading-tight text-(--k-muted)">relevé<br />chambre froide</span>
              </div>
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-xs text-(--k-faint)">Aperçu caméra (maquette : pas de caméra ici)</div>
              <ContextChips overlay chips={FAKE_CONTEXT.slice(1, 6)} className="absolute right-3 bottom-3 left-3" />
            </div>
            {sent ? (
              <div className="flex flex-col gap-2">
                <UploadRow fileName={`intervention-${job}.mp4`} sizeLabel="maquette : aucun envoi réel" progress={1} />
                <div className="text-center text-xs text-(--k-warning)">Maquette : rien n'a été envoyé.</div>
              </div>
            ) : (
              <>
                <VoiceNoteButton recording={dictating} onPressStart={() => setDictating(true)} onPressEnd={() => setDictating(false)} label="Maintenir pour dicter la vraie panne" />
                <div className="flex items-center justify-between px-2">
                  <span className="w-20 text-[11px] text-(--k-muted)">{hasVideo ? "Vidéo prête" : ""}</span>
                  <CameraCaptureButton
                    recording={rec}
                    elapsedSec={elapsed}
                    onToggle={() => {
                      if (rec) { setRec(false); setHasVideo(true); } else { setRecStart(Date.now()); setElapsed(0); setRec(true); }
                    }}
                  />
                  <button type="button" disabled={!hasVideo} onClick={() => setSent(true)} className="w-20 rounded-full bg-(--k-text) px-3 py-2 text-xs font-semibold text-(--k-bg) disabled:opacity-30">
                    Envoyer
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
        {/* notes */}
        <div className="flex w-[360px] flex-col gap-3">
          <Zone name="Geste principal"><p className="text-sm text-(--k-muted)">Appuyer sur le déclencheur pour filmer, puis maintenir pour dicter la vraie panne. Une action par écran.</p></Zone>
          <Zone name="Contexte automatique"><p className="text-sm text-(--k-muted)">Machine, historique, appel, heure, lieu, T° : ajoutés seuls en pastilles verre sur l'image (R4).</p></Zone>
          <Zone name="Envoi" note="R7"><p className="text-sm text-(--k-muted)">UploadRow avec la vraie progression Supabase Storage, puis rapport + facture prêts.</p></Zone>
          <Zone name="Vide / erreur"><p className="text-sm text-(--k-muted)">Aucune intervention aujourd'hui · caméra refusée → « Autoriser la caméra » · envoi échoué → « Réessayer », la vidéo reste sur le téléphone.</p></Zone>
        </div>
      </div>
    </div>
  );
}

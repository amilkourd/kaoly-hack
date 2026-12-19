"use client";
import { useState } from "react";
import { DitherBackdrop, InterventionTimeline, TranscriptView } from "@kaoly/ui";
import { MockBanner } from "../_components/MockBanner";
import { Zone } from "../_components/Zone";
import { FAKE_TIMELINE, FAKE_TRANSCRIPT } from "../_fixtures/fake-data";

export default function CallMock() {
  const [state, setState] = useState<"idle" | "call" | "done">("idle");
  return (
    <div className="relative min-h-screen">
      <DitherBackdrop />
      <div className="relative">
        <MockBanner refs="R7 panneau sur fond, R6 onde vocale, R1 actions teal, R2 fond tramé — direction pour voice-agent" />
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 p-8 md:grid-cols-[1fr_1fr]">
          <div className="flex flex-col items-center gap-5 rounded-(--k-radius-card) border border-(--k-border) bg-(--k-surface)/90 p-8 text-center backdrop-blur-xl">
            <div className="text-xl font-semibold">Parlez à l'agent</div>
            <div className="text-sm text-(--k-muted)">ex. : « ma chambre froide ne descend plus sous 8 °C »</div>
            <button
              type="button"
              onClick={() => setState((s) => (s === "call" ? "done" : "call"))}
              aria-label={state === "call" ? "Raccrocher" : "Appeler l'agent"}
              className="flex size-24 items-center justify-center rounded-full border-4 border-(--k-text) transition active:scale-95"
            >
              <span className={`bg-(--k-danger) transition-all ${state === "call" ? "size-9 rounded-md" : "size-20 rounded-full"}`} />
            </button>
            <div className="text-xs text-(--k-muted)">
              {state === "idle" && "Appuyez pour parler à l'agent (le micro est demandé à ce moment-là)"}
              {state === "call" && "Maquette : aucun appel réel — l'onde et le chrono suivront le vrai son"}
              {state === "done" && "Appel terminé (maquette)"}
            </div>
          </div>
          <Zone name="Transcription en direct" note="TranscriptView — actions teal intercalées">
            {state === "idle" ? (
              <p className="text-sm text-(--k-faint)">Vide tant que l'appel n'a pas commencé — jamais de fausse transcription dans l'app.</p>
            ) : (
              <TranscriptView items={FAKE_TRANSCRIPT} />
            )}
          </Zone>
          {state === "done" && (
            <Zone name="Fin d'appel" note="InterventionTimeline + lien Console" className="md:col-span-2">
              <InterventionTimeline steps={FAKE_TIMELINE} />
            </Zone>
          )}
          <Zone name="Erreurs" className="md:col-span-2">
            <p className="text-sm text-(--k-muted)">Micro refusé → explication + « Réessayer ». Agent injoignable → « L'agent ne répond pas, réessayez ».</p>
          </Zone>
        </div>
      </div>
    </div>
  );
}

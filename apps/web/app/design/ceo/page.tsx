"use client";
import { useState } from "react";
import { CockpitScreen, type AskStatus } from "@kaoly/ui";
import { DesignShell } from "../_components/DesignShell";
import { FAKE_BRAIN, FAKE_COCKPIT, fakeBrain } from "../_fixtures/fake-data";

/** Maquette du Cockpit (concept du 19 déc.) : `CockpitScreen` nourri par le jeu de démo. Rien n'est envoyé nulle part. */
export default function CeoMock() {
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState<string | null>(null);
  const hit = asked ? fakeBrain(asked) : null;
  const status: AskStatus = asked === null ? "idle" : hit ? "answered" : "unknown";
  return (
    <DesignShell active="ceo" refs="concept-cockpit, R8">
      <CockpitScreen
        sites={FAKE_COCKPIT.sites}
        flow={FAKE_COCKPIT.flow}
        highlight={FAKE_COCKPIT.highlight}
        ask={{ value: q, onChange: setQ, onSubmit: setAsked, status, answer: hit?.answer, sources: hit?.sources, suggestions: [FAKE_BRAIN.suggestions[1]], onClose: () => { setAsked(null); setQ(""); } }}
      />
    </DesignShell>
  );
}

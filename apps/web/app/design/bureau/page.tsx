"use client";
import { useState } from "react";
import { ConsoleScreen, type AskStatus } from "@kaoly/ui";
import { DesignShell } from "../_components/DesignShell";
import { FAKE_CONSOLE_DETAILS, FAKE_CONSOLE_REQUESTS, fakeAsk } from "../_fixtures/fake-data";

/**
 * Maquette de la Console (concept du 19 déc.) : `ConsoleScreen` nourri par le jeu de démo de `_fixtures`.
 * Les trois pilules et « Ask the Brain » agissent sur l'état local de la maquette : rien n'est envoyé nulle part.
 */
export default function BureauMock() {
  const [selected, setSelected] = useState<string>("c1");
  const [decided, setDecided] = useState<Record<string, "approved" | "rejected" | "dictated">>({});
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState<string | null>(null);
  const hit = asked ? fakeAsk(asked) : null;
  const status: AskStatus = asked === null ? "idle" : hit ? "answered" : "unknown";
  const detail = FAKE_CONSOLE_DETAILS[selected] ?? null;
  const verdict = decided[selected];
  const decide = (v: "approved" | "rejected" | "dictated") => () => setDecided((d) => ({ ...d, [selected]: v }));
  const [note, setNote] = useState<string | null>(null);

  return (
    <DesignShell active="bureau" refs="concept-console, R8">
      <ConsoleScreen
        requests={FAKE_CONSOLE_REQUESTS}
        selectedId={selected}
        onSelect={(id) => { setSelected(id); setAsked(null); setNote(null); }}
        detail={detail ? { ...detail, hint: note ?? (verdict ? `Mockup: ${verdict}, nothing was sent.` : null) } : null}
        onCallBack={() => setNote("Mockup: no call is placed.")}
        onRoute={() => setNote("Mockup: the route opens in the Map tab.")}
        onReject={decide("rejected")}
        onVoice={decide("dictated")}
        onApprove={decide("approved")}
        ask={{ value: q, onChange: setQ, onSubmit: (question) => setAsked(question), status, answer: hit?.answer, sources: hit?.sources, onClose: () => { setAsked(null); setQ(""); } }}
      />
    </DesignShell>
  );
}

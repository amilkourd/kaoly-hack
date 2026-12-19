"use client";
import { useState } from "react";
import { ConsoleScreen, type AskStatus, type ConsoleRequest } from "@kaoly/ui";
import { DesignShell } from "../_components/DesignShell";
import { FAKE_CONSOLE_DETAILS, FAKE_CONSOLE_REQUESTS, fakeAsk } from "../_fixtures/fake-data";

/**
 * Maquette de la Console (concept du 19 déc.) : `ConsoleScreen` nourri par le jeu de démo de `_fixtures`.
 * Les trois pilules agissent sur l'état local de la maquette (✓ → icône « fait » sur la carte, ✕ → icône d'alerte,
 * onde → point vert « en cours ») : rien n'est envoyé nulle part. « Call back » et « Route » ouvrent les maquettes voisines.
 */
export default function BureauMock() {
  const [selected, setSelected] = useState<string>("c1");
  const [decided, setDecided] = useState<Record<string, "approved" | "rejected" | "dictating">>({});
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState<string | null>(null);
  const hit = asked ? fakeAsk(asked) : null;
  const status: AskStatus = asked === null ? "idle" : hit ? "answered" : "unknown";
  const detail = FAKE_CONSOLE_DETAILS[selected] ?? null;
  const decide = (v: "approved" | "rejected" | "dictating") => () => setDecided((d) => ({ ...d, [selected]: v }));
  const requests: ConsoleRequest[] = FAKE_CONSOLE_REQUESTS.map((r) => ({
    ...r,
    status: decided[r.id] === "approved" ? "termine" : decided[r.id] === "rejected" ? "probleme" : r.status,
    live: decided[r.id] === "dictating",
    route: r.route ? { ...r.route, href: "/design/map" } : r.route,
  }));

  return (
    <DesignShell active="bureau" refs="concept-console, R8">
      <ConsoleScreen
        requests={requests}
        selectedId={selected}
        onSelect={(id) => { setSelected(id); setAsked(null); }}
        detail={detail ? { ...detail, callHref: "/design/call" } : null}
        onReject={decide("rejected")}
        onVoice={decide("dictating")}
        onApprove={decide("approved")}
        ask={{ value: q, onChange: setQ, onSubmit: (question) => setAsked(question), status, answer: hit?.answer, sources: hit?.sources, onClose: () => { setAsked(null); setQ(""); } }}
      />
    </DesignShell>
  );
}

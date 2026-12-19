"use client";
import { useState } from "react";
import {
  InterventionRow,
  MediaCard,
  OpsMap,
  PlanningGrid,
  RoleSwitcher,
  StatusPill,
  TranscriptView,
  ValidationBar,
  type InterventionStatus,
  type PlanningBlock,
} from "@kaoly/ui";
import { MockBanner } from "../_components/MockBanner";
import {
  FAKE_BLOCKS,
  FAKE_CONTEXT,
  FAKE_INTERVENTIONS,
  FAKE_POINTS,
  FAKE_SLOTS,
  FAKE_TECHS,
  FAKE_TRANSCRIPT,
} from "../_fixtures/fake-data";

const ROLES = [
  { id: "paris", label: "Bureau Paris" },
  { id: "lyon", label: "Bureau Lyon" },
  { id: "ceo", label: "CEO" },
];

export default function BureauMock() {
  const [role, setRole] = useState("paris");
  const [selected, setSelected] = useState("f1");
  const [statuses, setStatuses] = useState<Record<string, InterventionStatus>>({});
  const [blocks, setBlocks] = useState<PlanningBlock[]>(FAKE_BLOCKS);
  const [tab, setTab] = useState<"conversation" | "video">("conversation");
  const [lastAction, setLastAction] = useState<string | null>(null);

  const list = FAKE_INTERVENTIONS.map((i) => ({ ...i, status: statuses[i.id] ?? i.status }));
  const cur = list.find((i) => i.id === selected) ?? list[0];
  const decide = (s: InterventionStatus, label: string) => {
    setStatuses((m) => ({ ...m, [cur.id]: s }));
    setLastAction(`${label} — état local de la maquette, rien n'est enregistré.`);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <MockBanner refs="Linear (densité), Front (conversation + contexte), ServiceTitan (planning), Uber (carte)" />
      <header className="flex items-center gap-4 border-b border-(--k-border) px-4 py-2.5">
        <span className="font-semibold">Console Bureau</span>
        <span className="text-xs text-(--k-muted)">Paris + Lyon, une seule file</span>
        <RoleSwitcher className="ml-auto" roles={ROLES} value={role} onChange={setRole} />
      </header>

      <main className="grid flex-1 grid-cols-1 gap-3 p-3 xl:grid-cols-[minmax(380px,1fr)_minmax(420px,1.2fr)_minmax(360px,1fr)]">
        {/* File en direct */}
        <section className="flex flex-col overflow-hidden rounded-xl border border-(--k-border) bg-(--k-surface)">
          <div className="flex items-center justify-between border-b border-(--k-border) px-3 py-2 text-xs">
            <span className="font-medium">File d'interventions</span>
            <span className="text-(--k-muted)">{list.filter((i) => i.status === "a_valider" || i.status === "nouveau").length} à traiter</span>
          </div>
          <div className="flex-1 overflow-auto">
            {list.map((i) => (
              <InterventionRow key={i.id} {...i} selected={i.id === cur.id} onSelect={() => setSelected(i.id)} />
            ))}
          </div>
        </section>

        {/* Carte + planning */}
        <section className="flex flex-col gap-3">
          <OpsMap points={FAKE_POINTS} selectedId={cur.id} onSelect={(id) => FAKE_INTERVENTIONS.some((i) => i.id === id) && setSelected(id)} height={220} />
          <div>
            <div className="mb-1.5 flex items-center justify-between px-1 text-xs text-(--k-muted)">
              <span className="font-medium text-(--k-text)">Planning du jour</span>
              <span>glisser-déposer pour réaffecter</span>
            </div>
            <PlanningGrid
              technicians={FAKE_TECHS}
              slots={FAKE_SLOTS}
              blocks={blocks}
              onMove={(id, tech, start) => setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, technicianId: tech, start: Math.min(start, FAKE_SLOTS.length - b.span) } : b)))}
            />
          </div>
        </section>

        {/* Panneau contexte */}
        <section className="flex flex-col gap-3">
          <div className="rounded-xl border border-(--k-border) bg-(--k-surface) p-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-semibold">{cur.client}</div>
                <div className="text-xs text-(--k-muted)">{cur.address} · {cur.equipment}</div>
              </div>
              <StatusPill status={cur.status} />
            </div>
            <div className="mt-3 rounded-lg bg-(--k-surface2) p-2.5 text-xs">
              <div className="text-(--k-muted)">Panne prédite par le modèle de diagnostic</div>
              <div className="mt-0.5 flex items-baseline justify-between">
                <span className="text-sm font-medium">{cur.predictedFault}</span>
                <span className="font-mono text-(--k-accent)">{Math.round(cur.confidence * 100)} %</span>
              </div>
            </div>
          </div>
          <ValidationBar
            shortcuts
            model={{ decision: cur.confidence >= 0.6 ? "valider" : "refuser", confidence: cur.confidence }}
            onValidate={() => decide("planifie", "Validée")}
            onEdit={() => decide("a_valider", "Renvoyée en modification")}
            onReject={() => decide("probleme", "Refusée")}
          />
          {lastAction && <div className="px-1 text-[11px] text-(--k-warning)">{lastAction}</div>}
          <div className="flex gap-1 text-xs">
            {(["conversation", "video"] as const).map((t) => (
              <button key={t} type="button" onClick={() => setTab(t)} className={`rounded-md px-2.5 py-1 ${tab === t ? "bg-(--k-surface3) text-(--k-text)" : "text-(--k-muted)"}`}>
                {t === "conversation" ? "Conversation" : "Vidéo terrain"}
              </button>
            ))}
          </div>
          {tab === "conversation" ? (
            <div className="max-h-[420px] overflow-auto rounded-xl border border-(--k-border) bg-(--k-surface) p-3">
              <TranscriptView items={FAKE_TRANSCRIPT} />
            </div>
          ) : (
            <MediaCard title="Vidéo du technicien" subtitle="Jointe automatiquement au rapport" chips={FAKE_CONTEXT} />
          )}
        </section>
      </main>
    </div>
  );
}

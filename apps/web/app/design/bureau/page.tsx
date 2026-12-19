"use client";
import { useState } from "react";
import {
  InterventionRow,
  InterventionTimeline,
  KpiTile,
  MediaCard,
  OpsMap,
  PlanningGrid,
  StatusPill,
  TranscriptView,
  ValidationBar,
  type InterventionStatus,
  type PlanningBlock,
} from "@kaoly/ui";
import { DesignShell } from "../_components/DesignShell";
import { Zone } from "../_components/Zone";
import { FAKE_BLOCKS, FAKE_CONTEXT, FAKE_INTERVENTIONS, FAKE_POINTS, FAKE_ROUTE, FAKE_SLOTS, FAKE_TECHS, FAKE_TIMELINE, FAKE_TRANSCRIPT } from "../_fixtures/fake-data";

const MAPBOX = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

export default function BureauMock() {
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
  const todo = list.filter((i) => i.status === "a_valider" || i.status === "nouveau").length;

  return (
    <DesignShell active="bureau" title="Console Bureau" subtitle="Paris + Lyon, une seule file · mercredi 2 décembre 2026" refs="R2 coque, R1 timeline + tracé, R3 chiffres, R6 ✕/onde/✓, R4 onglets, R7 palette ⌘K">
      <Zone name="Bandeau" note="KpiTile — R3" className="mb-3">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <KpiTile label="À valider" value={String(todo)} />
          <KpiTile label="En cours" value={String(list.filter((i) => i.status === "en_cours").length)} />
          <KpiTile label="ETA moyen" value="20" unit="min" />
          <KpiTile label="Créées par l'agent aujourd'hui" value="2" />
        </div>
      </Zone>

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(440px,1.2fr)_minmax(360px,1fr)_minmax(360px,1fr)]">
        <Zone name="1 · File unique" note="InterventionRow — nouvelle = glisse en haut, point teal 10 s">
          <div className="overflow-hidden rounded-(--k-radius-inner) border border-(--k-border) bg-(--k-surface)">
            {list.map((i) => (
              <InterventionRow key={i.id} {...i} selected={i.id === cur.id} onSelect={() => setSelected(i.id)} />
            ))}
          </div>
        </Zone>

        <Zone name="2 · Fiche" note="R1 timeline · R3 confiance · R6 geste principal">
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2 px-1">
              <div>
                <div className="text-base font-semibold">{cur.client}</div>
                <div className="text-xs text-(--k-muted)">{cur.address} · {cur.equipment}</div>
              </div>
              <StatusPill status={cur.status} />
            </div>
            <div className="rounded-(--k-radius-inner) bg-(--k-surface2) p-4">
              <div className="text-xs text-(--k-muted)">Panne prédite</div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <span className="text-lg font-medium">{cur.predictedFault}</span>
                <span className="text-4xl font-semibold tabular-nums">{Math.round(cur.confidence * 100)}<span className="ml-1 text-sm text-(--k-muted)">%</span></span>
              </div>
            </div>
            <InterventionTimeline steps={FAKE_TIMELINE} />
            <ValidationBar
              shortcuts
              model={{ decision: cur.confidence >= 0.6 ? "valider" : "refuser", confidence: cur.confidence }}
              onValidate={() => decide("planifie", "Validée")}
              onEdit={() => decide("a_valider", "Modifier en dictant")}
              onReject={() => decide("probleme", "Refusée")}
            />
            {lastAction && <div className="px-2 text-[11px] text-(--k-warning)">{lastAction}</div>}
          </div>
        </Zone>

        <Zone name="3 · Carte + conversation" note="R1 tracé teal vers le technicien proposé (propose_slot)">
          <div className="flex flex-col gap-3">
            <OpsMap points={FAKE_POINTS} route={FAKE_ROUTE} mapboxToken={MAPBOX} selectedId={cur.id} onSelect={(id) => FAKE_INTERVENTIONS.some((i) => i.id === id) && setSelected(id)} height={200} />
            <div className="inline-flex self-start rounded-full bg-(--k-surface2) p-1 text-xs">
              {(["conversation", "video"] as const).map((t) => (
                <button key={t} type="button" onClick={() => setTab(t)} className={`rounded-full px-3 py-1.5 ${tab === t ? "bg-(--k-text) text-(--k-bg)" : "text-(--k-muted)"}`}>
                  {t === "conversation" ? "Conversation" : "Vidéo terrain"}
                </button>
              ))}
            </div>
            {tab === "conversation" ? (
              <div className="max-h-[360px] overflow-auto rounded-(--k-radius-inner) bg-(--k-surface) p-3">
                <TranscriptView items={FAKE_TRANSCRIPT} />
              </div>
            ) : (
              <MediaCard title="Vidéo du technicien" subtitle="Jointe automatiquement au rapport" chips={FAKE_CONTEXT} badge={{ value: "−8 °C", label: "relevé" }} />
            )}
          </div>
        </Zone>
      </div>

      <Zone name="Planning" note="PlanningGrid repliable — glisser-déposer" className="mt-3">
        <PlanningGrid
          technicians={FAKE_TECHS}
          slots={FAKE_SLOTS}
          blocks={blocks}
          onMove={(id, tech, start) => setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, technicianId: tech, start: Math.min(start, FAKE_SLOTS.length - b.span) } : b)))}
        />
      </Zone>
      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
        <Zone name="État vide"><p className="text-sm text-(--k-muted)">« Aucune demande en attente — l'agent répond aux appels » + nombre réel traité aujourd'hui.</p></Zone>
        <Zone name="État d'erreur"><p className="text-sm text-(--k-danger)">Connexion temps réel perdue — dernière mise à jour hh:mm. Validation désactivée.</p></Zone>
      </div>
    </DesignShell>
  );
}

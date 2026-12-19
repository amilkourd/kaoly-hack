"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { mockTrainingEvents } from "@kaoly/ml";
import {
  AccuracyChart,
  AppShell,
  AutomationGauge,
  CameraCaptureButton,
  ContextChips,
  DatasetCounter,
  DenseTable,
  DitherBackdrop,
  InterventionRow,
  InterventionTimeline,
  KpiTile,
  MediaCard,
  MoneyFlow,
  NeuralNetCanvas,
  OpsMap,
  PlanningGrid,
  RoleSwitcher,
  SiteBadge,
  StatCounters,
  StatusPill,
  TranscriptView,
  UploadRow,
  ValidationBar,
  type PlanningBlock,
} from "@kaoly/ui";
import { MockBanner } from "../_components/MockBanner";
import {
  FAKE_AUTOMATION,
  FAKE_BLOCKS,
  FAKE_CONTEXT,
  FAKE_DATASET,
  FAKE_INTERVENTIONS,
  FAKE_MONEY,
  FAKE_POINTS,
  FAKE_ROUTE,
  FAKE_SLOTS,
  FAKE_TECHS,
  FAKE_TECH_TABLE,
  FAKE_TIMELINE,
  FAKE_TRANSCRIPT,
  FAKE_VERSIONS,
} from "../_fixtures/fake-data";

const MAPBOX = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

const OUT_CODES = ["FROID-01", "FROID-02", "FROID-03", "FROID-04", "FROID-05", "GLACE-01", "GLACE-02", "ELEC-01", "MECA-01", "MECA-02", "EAU-01", "EAU-02", "CHAUD-01", "AUTRE"];

function Block({ name, refs, children, wide }: { name: string; refs: string; children: ReactNode; wide?: boolean }) {
  return (
    <section className={wide ? "md:col-span-2" : undefined}>
      <div className="mb-2 flex items-baseline justify-between px-1">
        <h2 className="font-mono text-sm text-(--k-text)">{name}</h2>
        <span className="text-[11px] text-(--k-faint)">{refs}</span>
      </div>
      {children}
    </section>
  );
}

export default function ComposantsPage() {
  // Faux événements d'entraînement (mock: true) aux dimensions du vrai réseau 278 → 32 → 16 → 14
  const events = useMemo(() => mockTrainingEvents(30, [278, 32, 16, 14]).map((e) => ({ ...e, outputNames: OUT_CODES })), []);
  const [ei, setEi] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = 0;
    const tick = (t: number) => {
      if (t - last > 220) {
        last = t;
        setEi((i) => {
          if (i + 1 >= events.length) { setPlaying(false); return i; }
          return i + 1;
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, events.length]);

  const [sel, setSel] = useState("f1");
  const [role, setRole] = useState("paris");
  const [rec, setRec] = useState(false);
  const [blocks, setBlocks] = useState<PlanningBlock[]>(FAKE_BLOCKS);
  const [decision, setDecision] = useState<string | null>(null);

  return (
    <AppShell
      backdrop={<DitherBackdrop />}
      activeId="composants"
      items={[
        { id: "index", label: "Galerie", icon: "◐", href: "/design" },
        { id: "composants", label: "Composants", icon: "◇", href: "/design/composants" },
        { id: "bureau", label: "Bureau", icon: "▤", href: "/design/bureau" },
        { id: "labo", label: "Labo IA", icon: "✺", href: "/design/labo" },
      ]}
    >
      <MockBanner refs="les 7 références d'Amil (design/references/)" />
      <div className="p-6">
        <h1 className="text-2xl font-semibold">Composants — concepts</h1>
        <p className="mt-1 max-w-2xl text-sm text-(--k-muted)">
          Les composants de <code className="font-mono">packages/ui</code> dans la direction des 7 références : noir profond, cartes très arrondies,
          gros chiffres, un seul accent teal lumineux, dégradé chaud pour l'argent, verre posé sur image tramée. Tout ce qui est affiché ici est factice.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-2">
          <Block name="KpiTile" refs="R3 gros chiffres, R6 compteurs">
            <div className="grid grid-cols-2 gap-3">
              <KpiTile label="Délai moyen d'intervention" value="26" unit="h" delta="−5 h" higherIsBetter={false} period="7 j" />
              <KpiTile label="Marge Lyon (mois)" value="XX" unit="k€" delta="−3 %" period="vs M-1" alert="Sous l'objectif" />
            </div>
          </Block>

          <Block name="StatCounters · DatasetCounter" refs="R6">
            <div className="flex flex-col gap-3">
              <div className="rounded-(--k-radius-card) border border-(--k-border) bg-(--k-surface) p-5">
                <StatCounters items={[{ label: "Appels", value: 14 }, { label: "Vidéos", value: 6 }, { label: "Validations", value: 31 }]} />
              </div>
              <DatasetCounter total={51} items={FAKE_DATASET} tag="factice" />
            </div>
          </Block>

          <Block name="InterventionTimeline" refs="R1 timeline à nœuds lumineux">
            <InterventionTimeline steps={FAKE_TIMELINE} eta={{ value: "20", unit: "minutes", label: "Arrivée du technicien" }} />
          </Block>

          <Block name="OpsMap" refs={`R1 carte éteinte + tracé teal, R3 ETA · ${MAPBOX ? "Mapbox actif" : "sans token"}`}>
            <OpsMap points={FAKE_POINTS} route={FAKE_ROUTE} mapboxToken={MAPBOX} selectedId={sel} onSelect={setSel} height={260} />
          </Block>

          <Block name="InterventionRow · StatusPill · SiteBadge" refs="R1, R4" wide>
            <div className="overflow-hidden rounded-(--k-radius-card) border border-(--k-border) bg-(--k-surface)">
              {FAKE_INTERVENTIONS.slice(0, 4).map((i) => (
                <InterventionRow key={i.id} {...i} selected={sel === i.id} onSelect={() => setSel(i.id)} />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(["nouveau", "a_valider", "planifie", "en_cours", "termine", "probleme"] as const).map((s) => <StatusPill key={s} status={s} />)}
              <SiteBadge site="paris" />
              <SiteBadge site="lyon" />
            </div>
          </Block>

          <Block name="ValidationBar" refs="R6 ✕ / onde / ✓">
            <div className="rounded-(--k-radius-card) border border-(--k-border) bg-(--k-surface) p-4">
              <ValidationBar
                shortcuts
                model={{ decision: "valider", confidence: 0.82 }}
                onReject={() => setDecision("Refusée")}
                onEdit={() => setDecision("Modifier en dictant")}
                onValidate={() => setDecision("Validée")}
              />
              <div className="mt-2 px-2 text-xs text-(--k-muted)">
                Dernière action : <b className="text-(--k-text)">{decision ?? "aucune"}</b> <span className="text-(--k-faint)">(état local, rien n'est enregistré)</span>
              </div>
            </div>
          </Block>

          <Block name="RoleSwitcher" refs="R4 contrôle segmenté">
            <div className="flex flex-col gap-2 rounded-(--k-radius-card) border border-(--k-border) bg-(--k-surface) p-5">
              <RoleSwitcher
                roles={[{ id: "paris", label: "Bureau Paris" }, { id: "lyon", label: "Bureau Lyon" }, { id: "ceo", label: "CEO" }, { id: "tech", label: "Technicien" }]}
                value={role}
                onChange={setRole}
              />
              <span className="text-xs text-(--k-muted)">Rôle choisi : {role} — 1 clic, sans mot de passe.</span>
            </div>
          </Block>

          <Block name="MediaCard · ContextChips" refs="R4 pastille −8 °C, R6 image tramée">
            <MediaCard title="Chambre froide 6 m³" subtitle="Boulangerie Exemple (factice) · Paris 11e" chips={FAKE_CONTEXT.slice(0, 4)} badge={{ value: "−8 °C", label: "relevé\nà l'arrivée" }} />
          </Block>

          <Block name="CameraCaptureButton · VoiceNote · UploadRow" refs="R4, R6, R7">
            <div className="relative flex flex-col gap-4 overflow-hidden rounded-(--k-radius-card) border border-(--k-border) bg-(--k-surface) p-5">
              <ContextChips overlay chips={FAKE_CONTEXT.slice(4)} />
              <CameraCaptureButton recording={rec} onToggle={() => setRec((r) => !r)} />
              <div className="rounded-(--k-radius-inner) border border-dashed border-(--k-border-strong) p-4 text-center text-xs text-(--k-muted)">
                Zone de dépôt (R7) — dans l'app, la vidéo filmée s'ajoute ici
              </div>
              <UploadRow fileName="intervention-F-0001.mp4" sizeLabel="exemple statique" progress={1} />
            </div>
          </Block>

          <Block name="TranscriptView" refs="R1 actions teal intercalées">
            <div className="max-h-[420px] overflow-auto rounded-(--k-radius-card) border border-(--k-border) bg-(--k-surface) p-4">
              <TranscriptView items={FAKE_TRANSCRIPT} />
            </div>
          </Block>

          <Block name="AutomationGauge" refs="R3">
            <AutomationGauge tasks={FAKE_AUTOMATION} threshold={0.9} />
          </Block>

          <Block name="NeuralNetCanvas" refs="R5 rubans, R1 teal · réseau 278 → 32 → 16 → 14 (entrée échantillonnée)" wide>
            <NeuralNetCanvas event={events[ei]} height={420} />
            <div className="mt-2 flex items-center gap-3 px-1 text-xs text-(--k-muted)">
              <button type="button" onClick={() => { setEi(0); setPlaying(true); }} className="rounded-full bg-(--k-surface3) px-3 py-1.5 text-(--k-text) hover:bg-(--k-border-strong)">
                {playing ? "Lecture…" : "Rejouer les événements factices"}
              </button>
              <span>Événements <code className="font-mono">mockTrainingEvents()</code> (mock: true) — aucun réseau n'est entraîné ici.</span>
            </div>
          </Block>

          <Block name="AccuracyChart" refs="R3 tracé en dégradé">
            <AccuracyChart points={events.slice(0, ei + 1).map((e) => ({ x: e.epoch, accuracy: e.valAccuracy ?? e.accuracy }))} threshold={0.9} />
          </Block>

          <Block name="AccuracyChart (par version)" refs="R3">
            <AccuracyChart points={FAKE_VERSIONS} xLabel="version du modèle" />
          </Block>

          <Block name="MoneyFlow (Sankey)" refs="R5 flux chauds — alimenté par les vraies données dans /ceo" wide>
            <MoneyFlow columns={FAKE_MONEY.columns} links={FAKE_MONEY.links} formatValue={(v) => `${v} (unités factices)`} />
          </Block>

          <Block name="PlanningGrid" refs="R1, R4 — glisser-déposer" wide>
            <PlanningGrid
              technicians={FAKE_TECHS}
              slots={FAKE_SLOTS}
              blocks={blocks}
              onMove={(id, tech, start) => setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, technicianId: tech, start: Math.min(start, FAKE_SLOTS.length - b.span) } : b)))}
            />
          </Block>

          <Block name="DenseTable" refs="R3, R7 — tri, filtre, ↑ ↓" wide>
            <DenseTable
              rows={FAKE_TECH_TABLE}
              rowKey={(r) => r.id}
              columns={[
                { key: "tech", header: "Technicien", value: (r) => r.tech },
                { key: "site", header: "Ville", value: (r) => r.site },
                { key: "n", header: "Interventions", value: (r) => r.interventions, align: "right" },
                { key: "m", header: "Marge (factice)", value: (r) => r.margin, align: "right", render: (r) => `${r.margin.toLocaleString("fr-FR")} €` },
                { key: "a", header: "Admin h/sem", value: (r) => r.admin, align: "right" },
              ]}
            />
          </Block>
        </div>
      </div>
    </AppShell>
  );
}

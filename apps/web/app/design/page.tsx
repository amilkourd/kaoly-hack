import Link from "next/link";
import { MockBanner } from "./_components/MockBanner";

const MOCKS = [
  { href: "/design/composants", name: "Composants — concepts", solves: "La bibliothèque packages/ui dans la direction des 7 références", refs: "R1 → R7", comps: "tous", ready: true },
  { href: "/design/bureau", name: "Console Bureau", solves: "Une seule file Paris + Lyon, valider en 1 clic, carte, planning, conversation", refs: "R1, R2, R4, R6", comps: "InterventionRow, OpsMap, PlanningGrid, ValidationBar, TranscriptView, MediaCard, RoleSwitcher", ready: true },
  { href: "/design/labo", name: "Labo IA", solves: "La boucle de données visible : le réseau s'entraîne, la précision monte", refs: "R5, R1, R3, R6", comps: "NeuralNetCanvas, AccuracyChart, DatasetCounter, AutomationGauge", ready: true },
  { href: "/design/terrain", name: "Terrain — page caméra", solves: "Filmer, contexte ajouté seul, dicter la vraie panne, envoyer", refs: "R4, R6, R7", comps: "CameraCaptureButton, ContextChips, VoiceNoteButton, UploadRow, StatCounters", ready: true },
  { href: "/design/ceo", name: "Cockpit CEO", solves: "Paris vs Lyon, où part l'argent, journal des agents", refs: "R3, R5, R2, R6", comps: "KpiTile, MoneyFlow, DenseTable, StatCounters", ready: true },
  { href: "/design/call", name: "Appeler l'agent (/call)", solves: "Direction pour voice-agent : un bouton, la transcription en direct", refs: "R7, R6, R1, R2", comps: "TranscriptView, InterventionTimeline, DitherBackdrop", ready: true },
  { href: "/design/landing", name: "Landing", solves: "Hero + 3 blocs + « Appeler l'agent »", refs: "R2, R7, R1, R3", comps: "décrite dans DESIGN_NOTES.md", ready: false },
];

export default function DesignIndex() {
  return (
    <div>
      <MockBanner />
      <div className="mx-auto max-w-5xl p-8">
        <h1 className="text-3xl font-semibold">Galerie design</h1>
        <p className="mt-1 text-sm text-(--k-muted)">Maquettes à valider par Amil. Direction : <code className="font-mono">design/DESIGN_NOTES.md</code>.</p>
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {MOCKS.map((m) => {
            const inner = (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-semibold">{m.name}</span>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] ${m.ready ? "bg-(--k-accent-soft) text-(--k-accent)" : "bg-(--k-surface3) text-(--k-muted)"}`}>{m.ready ? "en ligne" : "à venir"}</span>
                </div>
                <p className="mt-2 text-sm text-(--k-muted)">{m.solves}</p>
                <p className="mt-3 text-[11px] text-(--k-faint)">Réfs : {m.refs}</p>
                <p className="text-[11px] text-(--k-faint)">Composants : {m.comps}</p>
              </>
            );
            return m.ready ? (
              <Link key={m.href} href={m.href} className="rounded-(--k-radius-card) border border-(--k-border) bg-(--k-surface) p-5 transition hover:border-(--k-border-strong)">
                {inner}
              </Link>
            ) : (
              <div key={m.href} className="rounded-(--k-radius-card) border border-dashed border-(--k-border) p-5 opacity-70">{inner}</div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

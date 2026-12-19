"use client";
import { useState } from "react";
import {
  AppShell,
  AskBar,
  DiagnosisStages,
  FileCard,
  FrostLogo,
  IconCall,
  IconCheck,
  IconClock,
  IconClose,
  IconCockpit,
  IconComponents,
  IconConsole,
  IconEquipment,
  IconField,
  IconGuide,
  IconHistory,
  IconInvoice,
  IconJob,
  IconLab,
  IconPin,
  IconThermometer,
  IconUser,
  IconVideo,
  IconWave,
  InterventionRow,
  InterventionTimeline,
  KpiTile,
  MediaCard,
  MoneyFlow,
  OpsMap,
  Page,
  PageHeader,
  Panel,
  ReadingBadge,
  RouteCard,
  RowList,
  SegmentedControl,
  StatBar,
  StatusPill,
  ValidationBar,
  type AskStatus,
} from "@kaoly/ui";
import { DesignShell } from "../_components/DesignShell";
import { MockBanner } from "../_components/MockBanner";
import { RefPair } from "../_components/RefPair";
import { FAKE_ASK, fakeAsk, FAKE_INTERVENTIONS, FAKE_MONEY, FAKE_ON_THE_WAY, FAKE_POINTS, FAKE_ROUTE, FAKE_STAGES, FAKE_TIMELINE } from "../_fixtures/fake-data";

const MAPBOX = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
const R8_BG = "#eef1f4";

const RAIL = [
  { id: "bureau", label: "Office console", icon: <IconConsole size={22} /> },
  { id: "ceo", label: "Cockpit", icon: <IconCockpit size={22} /> },
  { id: "labo", label: "Brain", icon: <IconLab size={22} /> },
  { id: "terrain", label: "Field camera", icon: <IconField size={22} /> },
  { id: "call", label: "Call Kelvin", icon: <IconCall size={22} /> },
];
const RAIL_FOOT = [{ id: "comp", label: "Components", icon: <IconComponents size={22} /> }];

export default function ComponentsVsReferences() {
  const [rail, setRail] = useState("bureau");
  const [seg, setSeg] = useState("job");
  const [open, setOpen] = useState("f1");
  const [last, setLast] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [status, setStatus] = useState<AskStatus>("idle");
  const [asked, setAsked] = useState("");
  const [f1, f2, f3] = FAKE_INTERVENTIONS;

  return (
    <DesignShell active="composants" banner={false}>
      <Page>
        <PageHeader title="Components next to their references" actions={<MockBanner />} />

        <RefPair name="Shell" zone="R8" src="/design-refs/r8-coque.png" refWidth={420} refBg={R8_BG}>
          <div className="overflow-hidden rounded-[44px]">
            <AppShell className="h-[620px]!" items={RAIL} footerItems={RAIL_FOOT} activeId={rail} onSelect={setRail} homeHref="/design/composants">
              <div className="w-[380px] py-6">
                <RowList>
                  <InterventionRow {...f1} selected onSelect={() => setOpen("f1")} />
                  <InterventionRow {...f3} onSelect={() => setOpen("f3")} />
                </RowList>
              </div>
            </AppShell>
          </div>
        </RefPair>

        <RefPair name="Request card" zone="R8" src="/design-refs/r8-cartes.png" refWidth={380} refBg={R8_BG}>
          <RowList className="w-[400px] max-w-full">
            <InterventionRow {...f1} selected={open === "f1"} onSelect={() => setOpen("f1")} />
            <InterventionRow {...f3} selected={open === "f3"} onSelect={() => setOpen("f3")} progress={3 / 5} />
          </RowList>
        </RefPair>

        <RefPair name="Route card" zone="R8" src="/design-refs/r8-mini-carte.png" refWidth={380} refBg={R8_BG}>
          <RowList className="w-[400px] max-w-full">
            <InterventionRow {...f2} selected={open === "f2"} onSelect={() => setOpen("f2")} footer={<RouteCard {...FAKE_ON_THE_WAY} onRoute={() => setOpen("f2")} />} />
          </RowList>
        </RefPair>

        <RefPair name="Ask the Brain" zone="R8" src="/design-refs/r8-recherche.png" refWidth={380} refBg={R8_BG}>
          <AskBar
            className="max-w-[820px]"
            value={question}
            onChange={(v) => { setQuestion(v); if (!v) setStatus("idle"); }}
            onSubmit={(q) => { setAsked(q); setStatus(fakeAsk(q) ? "answered" : "unknown"); }}
            status={status}
            answer={fakeAsk(asked)?.answer}
            sources={fakeAsk(asked)?.sources}
            suggestions={FAKE_ASK.suggestions}
            coverage={FAKE_ASK.coverage}
          />
        </RefPair>

        <RefPair name="Detail panel" zone="R8" src="/design-refs/r8-fiche.png" refWidth={300} refBg={R8_BG}>
          <Panel className="flex max-w-[560px] flex-col p-9!">
            <StatusPill status="termine" className="self-start" />
            <div className="mt-6 font-display text-[32px] leading-[1.1] font-semibold tracking-[-0.02em]">{f1.client}</div>
            <p className="mt-2 text-[17px] text-(--k-muted)">{f1.equipment}, {f1.address}</p>
            <DiagnosisStages className="mt-8" report={FAKE_STAGES.report} possibleCause={{ label: f1.predictedFault, confidence: f1.confidence }} confirmed={{ label: f1.predictedFault }} />
            <div className="mt-8 flex flex-wrap gap-3">
              <FileCard title="Field video" meta="8.5 MB" icon={<IconVideo size={22} />} />
              <FileCard title="Report" meta="2 pages" icon={<IconInvoice size={22} />} />
            </div>
            <div className="mt-8 rounded-[24px] bg-(--k-surface) p-5">
              <ValidationBar shortcuts model={null} onReject={() => setLast("Rejected")} onEdit={() => setLast("Edit by voice")} onValidate={() => setLast("Approved")} />
              {last && <p role="status" className="mt-3 text-center">{last}</p>}
            </div>
          </Panel>
        </RefPair>

        <RefPair name="InterventionTimeline + OpsMap" zone="R1" src="/design-refs/r1-carte-trajet.png" refWidth={320} refBg="#383838">
          <InterventionTimeline
            className="w-[440px] max-w-full"
            steps={FAKE_TIMELINE}
            eta={{ value: FAKE_ROUTE.eta.value, unit: FAKE_ROUTE.eta.unit }}
            aside={<OpsMap variant="bare" focus="route" points={[]} route={FAKE_ROUTE} mapboxToken={MAPBOX} />}
          />
        </RefPair>

        <RefPair name="OpsMap + KpiTile" zone="R3" src="/design-refs/r3-widget.png" refWidth={300} refBg="#3a3a3a">
          <div className="flex flex-wrap items-start gap-3">
            <OpsMap className="w-[380px] max-w-full" sites={["paris"]} focus="route" points={[]} route={FAKE_ROUTE} mapboxToken={MAPBOX} height={400} />
            <div className="flex w-[260px] flex-col gap-3">
              <KpiTile label="To validate" value="4" />
              <KpiTile label="Late on site" value="1" delta="+1" higherIsBetter={false} alert="Over 45 minutes late" />
            </div>
            <OpsMap className="min-w-[520px] flex-1" points={FAKE_POINTS} mapboxToken={MAPBOX} selectedId="f1" height={300} />
          </div>
        </RefPair>

        <RefPair name="ValidationBar" zone="R6" src="/design-refs/r6-barre-validation.png" refWidth={320} refBg="#5b4a44">
          <Panel className="w-[420px] max-w-full">
            <ValidationBar shortcuts model={{ decision: "valider", confidence: 0.82 }} onReject={() => setLast("Rejected")} onEdit={() => setLast("Edit by voice")} onValidate={() => setLast("Approved")} />
          </Panel>
        </RefPair>

        <RefPair name="MediaCard + reading badge" zone="R4" src="/design-refs/r4-carte-media.png" refWidth={330} refBg="#0b0e13">
          <div className="flex flex-wrap items-start gap-5">
            <MediaCard className="w-[360px] max-w-full" title="Chambre froide 6 m³" subtitle="Paris 11e" badge={{ value: "−8°C", label: "Temperature", caption: "Measured on site" }} chips={[]} />
            <div className="flex flex-col items-start gap-3">
              <ReadingBadge value="−8°C" label="Temperature" caption="Measured on site" />
              <StatBar items={[{ icon: <IconJob size={20} />, value: "26", label: "jobs" }, { icon: <IconPin size={20} />, value: "112", label: "km" }, { icon: <IconEquipment size={20} />, value: "8", label: "units" }]} />
              <SegmentedControl aria-label="Sample view" iconOnly value={seg} onChange={setSeg} items={[{ id: "job", label: "Job", icon: <IconJob size={20} /> }, { id: "equipment", label: "Equipment", icon: <IconEquipment size={20} /> }, { id: "history", label: "History", icon: <IconHistory size={20} /> }]} />
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill status="nouveau" /> <StatusPill status="a_valider" /> <StatusPill status="planifie" /> <StatusPill status="en_cours" /> <StatusPill status="termine" /> <StatusPill status="probleme" />
              </div>
            </div>
          </div>
        </RefPair>

        <section className="flex flex-col gap-4">
          <h2 className="font-display text-[24px] font-medium tracking-[-0.01em]">Money flow</h2>
          <MoneyFlow columns={FAKE_MONEY.columns} links={FAKE_MONEY.links} alerts={FAKE_MONEY.alerts} totalLabel="Invoiced" formatValue={(v) => `€${Math.round(v)}k`} height={340} />
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="font-display text-[24px] font-medium tracking-[-0.01em]">Logo and icons</h2>
          <div className="flex flex-wrap items-stretch gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/design-refs/logo-reference.png" alt="Reference: logo zone of the brand image" className="block h-[120px] w-auto rounded-[24px]" />
            <div className="flex h-[120px] items-center rounded-[24px] bg-(--k-night) px-8 text-white"><FrostLogo size={64} /></div>
            <Panel className="flex h-[120px] items-center gap-6"><FrostLogo size={40} /><FrostLogo variant="symbol" size={40} /></Panel>
            <Panel className="flex flex-wrap items-center gap-1" padded={false}>
              <div className="flex max-w-[460px] flex-wrap gap-1 p-5">
                {[IconConsole, IconCockpit, IconLab, IconField, IconCall, IconComponents, IconGuide, IconClose, IconWave, IconCheck, IconUser, IconJob, IconEquipment, IconHistory, IconClock, IconPin, IconThermometer].map((I, i) => (
                  <span key={i} className="flex size-[42px] items-center justify-center"><I size={22} /></span>
                ))}
              </div>
            </Panel>
          </div>
        </section>
      </Page>
    </DesignShell>
  );
}

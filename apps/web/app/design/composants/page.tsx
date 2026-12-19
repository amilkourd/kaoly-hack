"use client";
import { useState } from "react";
import {
  AppShell,
  BigNumber,
  Caption,
  ContextChips,
  FrostLogo,
  GlassPanel,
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
  IconJob,
  IconLab,
  IconPin,
  IconSnow,
  IconThermometer,
  IconUser,
  IconWave,
  InterventionTimeline,
  KpiTile,
  MediaCard,
  OpsMap,
  Page,
  PageHeader,
  Panel,
  ReadingBadge,
  SectionHeader,
  SegmentedControl,
  StatBar,
  StatusPill,
  ValidationBar,
} from "@kaoly/ui";
import { DesignShell } from "../_components/DesignShell";
import { RefPair } from "../_components/RefPair";
import { FAKE_CONTEXT, FAKE_POINTS, FAKE_ROUTE, FAKE_TIMELINE } from "../_fixtures/fake-data";

const MAPBOX = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
const POSTER = "/brand/glacier-1600.webp";

const RAIL = [
  { id: "bureau", label: "Office console", icon: <IconConsole size={22} /> },
  { id: "ceo", label: "CEO cockpit", icon: <IconCockpit size={22} /> },
  { id: "labo", label: "AI lab", icon: <IconLab size={22} /> },
  { id: "terrain", label: "Field camera", icon: <IconField size={22} /> },
  { id: "call", label: "Call Kelvin", icon: <IconCall size={22} /> },
];
const RAIL_FOOT = [
  { id: "comp", label: "Components", icon: <IconComponents size={22} /> },
  { id: "guide", label: "Guide", icon: <IconGuide size={22} /> },
];

export default function ComponentsVsReferences() {
  const [rail, setRail] = useState("bureau");
  const [seg, setSeg] = useState("job");
  const [last, setLast] = useState<string | null>(null);

  return (
    <DesignShell active="composants" refs="R1, R2, R3, R4, R6">
      <Page>
        <PageHeader title="Components next to their references" subtitle="Step 1 — the shell and six key components. Left: the cropped zone of the reference. Right: the Frost component, sample content." />

        <RefPair name="Shell" zone="R2 — black rail, rounded panel on the dithered image" src="/design-refs/r2-coque.png" refWidth={300} refBg="#6b7b7b" taken="Taken literally: black frame, 62 px rail, white thin-stroke icons 53 px apart, active icon in a dark grey disc, two icons and a disc at the bottom, 20 px panel radius. Changed: the image (our glacier) and the glass, which is light with dark ink.">
          <div className="overflow-hidden rounded-[26px]">
            <AppShell
              className="h-[640px]!"
              items={RAIL}
              footerItems={RAIL_FOOT}
              activeId={rail}
              onSelect={setRail}
              homeHref="/design/composants"
              account={<span className="flex size-[30px] items-center justify-center rounded-full bg-(--k-ivory) text-[11px] font-semibold text-(--k-night)" title="Sample account">AK</span>}
            >
              <div className="flex flex-col items-end gap-4 p-6">
                <div className="flex w-[250px] flex-col gap-4">
                  <SectionHeader icon={<IconJob size={17} />} title="Request" />
                  <GlassPanel>
                    <div className="text-[17px] leading-tight">Chambre froide 6 m³</div>
                    <div className="mt-2 text-[14px] text-(--k-muted)">Sample customer</div>
                    <div className="mt-7 text-[14px] text-(--k-muted)">Setpoint</div>
                    <div className="mt-1 text-[22px] leading-none font-medium tabular-nums">3 °C</div>
                  </GlassPanel>
                  <GlassPanel>
                    <div className="text-[17px] leading-tight">Vitrine réfrigérée</div>
                    <div className="mt-7 text-[14px] text-(--k-muted)">Reading</div>
                    <div className="mt-1 text-[22px] leading-none font-medium tabular-nums">8 °C</div>
                  </GlassPanel>
                </div>
              </div>
            </AppShell>
          </div>
        </RefPair>

        <RefPair name="Glass panel" zone="R2 — glass card (“Kimi-K2 · Input · $1.50”)" src="/design-refs/r2-carte-verre.png" refWidth={210} refBg="#8fa5a8" taken="Same radius (20 px), padding (22 px) and type scale: 17 px title, 14 px grey label, 22 px medium amount. The glass is light instead of dark: white at 52 % with blur, dark ink.">
          <div className="flex flex-wrap items-start gap-4 p-4">
            <div className="flex w-[250px] flex-col gap-3">
              <SectionHeader icon={<IconEquipment size={17} />} title="Equipment" />
              <GlassPanel>
                <div className="text-[17px] leading-tight">Chambre froide 6 m³</div>
                <div className="mt-2.5 flex items-center gap-2 text-[14px] text-(--k-muted)">
                  <span className="flex size-6 items-center justify-center rounded-md bg-(--k-text)/[0.07]"><IconSnow size={15} /></span>
                  <span className="font-mono text-[13px]">R-449A</span>
                </div>
                <div className="mt-7 text-[14px] text-(--k-muted)">Setpoint</div>
                <div className="mt-1 text-[22px] leading-none font-medium tabular-nums">3 °C</div>
              </GlassPanel>
            </div>
            <Panel tone="paper" className="w-[250px]">
              <Caption className="text-(--k-muted)">tone=&quot;paper&quot;</Caption>
              <div className="mt-3 text-[17px] leading-tight">Solid light card (R4)</div>
            </Panel>
            <Panel tone="night" className="w-[250px]">
              <Caption className="text-(--k-night-muted)">tone=&quot;night&quot;</Caption>
              <div className="mt-3 text-[17px] leading-tight">Instrument (R1, R3)</div>
            </Panel>
          </div>
        </RefPair>

        <RefPair name="KpiTile" zone="R3 — “Turn right 120 m”, “Arrival 6:42 PM”, red-ring disc" src="/design-refs/r3-widget.png" refWidth={300} refBg="#3a3a3a" taken="Taken literally: 17 px grey label, 46 px medium figure with tight tracking, 17 px unit on the baseline, 44 px disc with a 3 px red ring, 32 px card radius. Default tone in the app is light glass (same proportions); tone=&quot;night&quot; is the reference card.">
          <div className="flex flex-wrap items-start gap-4 p-4">
            <KpiTile tone="night" className="w-[270px]" label="Average arrival" value="26" unit="h" delta="+2 h" higherIsBetter={false} period="7 days" alert="Above target" />
            <KpiTile className="w-[230px]" label="To validate" value="4" period="New requests from Kelvin" />
            <KpiTile className="w-[230px]" label="Model confidence" value="82" unit="%" period="Possible cause" />
            <Panel tone="night" className="w-[230px]">
              <BigNumber label="Arrival" value="14:40" />
            </Panel>
          </div>
        </RefPair>

        <RefPair name="InterventionTimeline + OpsMap" zone="R1 — dashed line with nodes, map bleeding off the right edge, one teal route" src="/design-refs/r1-carte-trajet.png" refWidth={320} refBg="#383838" taken="Taken literally: near-black card (32 px radius), 1.5 px dashed line, white dot in a grey ring (30 px), unlit rings for what is still to come, 17 px labels with a 13 px grey sub-label, one thick route with a halo, white cursor, “20 / minutes” bottom right. Changed: the route is glacier turquoise; the map is a Mapbox style, desaturated and darkened.">
          <div className="flex flex-wrap items-start gap-4 p-4">
            <InterventionTimeline
              className="w-[420px] max-w-full"
              steps={FAKE_TIMELINE}
              eta={{ value: FAKE_ROUTE.eta.value, unit: FAKE_ROUTE.eta.unit }}
              aside={<OpsMap variant="bare" focus="route" points={[]} route={FAKE_ROUTE} mapboxToken={MAPBOX} />}
            />
            <InterventionTimeline className="w-[330px] max-w-full" steps={FAKE_TIMELINE} />
          </div>
        </RefPair>

        <RefPair name="OpsMap" zone="R3 — dark map, barely visible roads, thick route, white triangle, big figure, corner captions" src="/design-refs/r3-widget.png" refWidth={300} refBg="#3a3a3a" taken="Taken: the dark instrument card (32 px), the white triangle for a technician, the big arrival figure bottom left, tiny spaced capitals for the legend. Paris and Lyon share one card; a job is a white dot, turquoise when in progress, red for an issue.">
          <div className="flex flex-wrap items-start gap-4 p-4">
            <OpsMap className="w-[380px] max-w-full" sites={["paris"]} focus="route" points={[]} route={FAKE_ROUTE} mapboxToken={MAPBOX} height={400} />
            <OpsMap className="min-w-[520px] flex-1" points={FAKE_POINTS} route={FAKE_ROUTE} mapboxToken={MAPBOX} selectedId="f1" height={300} />
          </div>
        </RefPair>

        <RefPair name="ValidationBar" zone="R6 — three glass pills: ✕ wide, waveform narrow, ✓ wide; centred grey caption" src="/design-refs/r6-carte.png" refWidth={250} refBg="#000" taken="Taken literally: three pills of the same tone, 50 px high, the middle one narrow, 10 px gaps, centred grey caption underneath. On a light panel the glass becomes ink at 8 %; tone=&quot;glass&quot; is the reference treatment, for use on an image.">
          <div className="flex flex-wrap items-start gap-4 p-4">
            <div className="relative w-[330px] overflow-hidden rounded-[28px] bg-(--k-night)">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={POSTER} alt="" className="absolute inset-0 size-full object-cover object-[left_bottom]" />
              <div className="absolute inset-0 bg-linear-to-b from-transparent via-(--k-night)/45 to-(--k-night)/85" />
              <div className="relative flex flex-col px-[22px] pt-[20px] pb-[22px] text-white">
                <span className="inline-flex h-[30px] w-fit items-center rounded-full bg-(--k-night)/70 px-3.5 text-[12px] font-medium backdrop-blur-md">Request</span>
                <div className="mt-[120px] text-[19px] leading-[1.25] font-medium">2 DEC:<br />Chambre froide bloquée à 8 °C</div>
                <p className="mt-3 border-l-[1.5px] border-white/40 pl-3 text-[13px] leading-snug text-white/60">Possible cause · fuite de fluide frigorigène. Not confirmed on site yet.</p>
                <ValidationBar tone="glass" className="mt-5" model={{ decision: "valider", confidence: 0.82 }} onReject={() => setLast("Reject")} onEdit={() => setLast("Edit by voice")} onValidate={() => setLast("Approve")} />
              </div>
            </div>
            <GlassPanel className="w-[330px]">
              <ValidationBar shortcuts model={null} onReject={() => setLast("Reject")} onEdit={() => setLast("Edit by voice")} onValidate={() => setLast("Approve")} />
              <p role="status" className="mt-2 text-center">{last ? `Pressed: ${last} — mockup, nothing is saved.` : "Press a pill: the mockup only echoes it."}</p>
            </GlassPanel>
          </div>
        </RefPair>

        <RefPair name="MediaCard + reading badge" zone="R4 — photo card, black “−8 °C” badge, glass pill, centred title, pill stats bar" src="/design-refs/r4-carte-media.png" refWidth={330} refBg="#0b0e13" taken="Taken literally: 36 px photo card on a very light card, black badge with dot-matrix figures and two tiny lines, glass pill bottom right, centred title (Bricolage Grotesque) and grey subtitle, grey pill bar of stats with thin icons. The picture here is the brand image, standing in for a technician's video.">
          <div className="flex flex-wrap items-start gap-4 p-4">
            <MediaCard
              className="w-[400px] max-w-full"
              title="Chambre froide 6 m³"
              subtitle="Sample customer, Paris 11e"
              poster={POSTER}
              alt="Brand image used as a stand-in for field media"
              badge={{ value: "−8°C", label: "Temperature", caption: "Measured on site" }}
              overlay={<ContextChips overlay chips={[{ kind: "heure", label: "Recorded", value: "16:42" }]} />}
              chips={FAKE_CONTEXT}
            />
            <div className="flex flex-col items-start gap-3">
              <ReadingBadge value="−8°C" label="Temperature" caption="Measured on site" />
              <ReadingBadge value="3°C" label="Setpoint" caption="Customer report" />
              <MediaCard className="w-[300px]" title="No media yet" subtitle="Empty state" chips={[]} />
            </div>
          </div>
        </RefPair>

        <RefPair name="StatBar" zone="R4 — grey pill bar: “26 ski runs · 112 km · 8 types”" src="/design-refs/r4-barre-stats.png" refWidth={396} refBg="#e6e6e6" frostBg="paper" taken="Taken literally: one pill (50 px high), 16 px grey text, thin 20 px icons, 28 px between stats.">
          <div className="flex flex-col gap-3">
            <StatBar items={[{ icon: <IconJob size={20} />, value: "26", label: "jobs" }, { icon: <IconPin size={20} />, value: "112", label: "km" }, { icon: <IconEquipment size={20} />, value: "8", label: "units" }]} />
            <StatBar items={[{ icon: <IconHistory size={20} />, value: "2", label: "faults / 12 months" }, { icon: <IconClock size={20} />, value: "16:42" }, { icon: <IconThermometer size={20} />, value: "6 °C", label: "outside" }]} />
          </div>
        </RefPair>

        <RefPair name="SegmentedControl / Tabs / RoleSwitcher" zone="R4 — pill segmented control, active segment black" src="/design-refs/r4-segmente.png" refWidth={266} refBg="#e6e6e6" frostBg="paper" taken="Taken literally: grey pill track, 3 px inset, black active pill, icons only in the reference (first row). With labels for roles and tabs (second row).">
          <div className="flex flex-col items-start gap-4">
            <SegmentedControl aria-label="Sample view" iconOnly value={seg} onChange={setSeg} items={[{ id: "job", label: "Job", icon: <IconJob size={20} /> }, { id: "equipment", label: "Equipment", icon: <IconEquipment size={20} /> }, { id: "history", label: "History", icon: <IconHistory size={20} /> }]} />
            <SegmentedControl aria-label="Sample role" value={seg} onChange={setSeg} items={[{ id: "job", label: "Paris office" }, { id: "equipment", label: "Lyon office" }, { id: "history", label: "CEO" }]} />
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status="nouveau" /> <StatusPill status="a_valider" /> <StatusPill status="planifie" /> <StatusPill status="en_cours" /> <StatusPill status="termine" /> <StatusPill status="probleme" />
            </div>
          </div>
        </RefPair>

        <section className="flex flex-col gap-3">
          <h2>Logo and icons</h2>
          <div className="flex flex-wrap items-stretch gap-4">
            <div className="flex flex-col gap-2">
              <Caption className="text-(--k-muted)">Reference (brand image, ×8)</Caption>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/design-refs/logo-reference.png" alt="Logo zone of the brand image" className="block h-[120px] w-auto rounded-[20px]" />
            </div>
            <div className="flex flex-col gap-2">
              <Caption className="text-(--k-muted)">Frost (SVG)</Caption>
              <div className="flex h-[120px] items-center rounded-[20px] bg-[#84a1a7] px-8 text-white"><FrostLogo size={72} /></div>
            </div>
            <div className="flex flex-col gap-2">
              <Caption className="text-(--k-muted)">Ink, symbol alone</Caption>
              <GlassPanel className="flex h-[120px] items-center gap-6"><FrostLogo size={40} /><FrostLogo variant="symbol" size={40} /></GlassPanel>
            </div>
          </div>
          <div className="flex flex-wrap items-start gap-4">
            <figure className="flex flex-col gap-2">
              <Caption className="text-(--k-muted)">Reference (R2 rail)</Caption>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/design-refs/r2-rail-haut.png" alt="Reference crop: R2 rail icons" className="block h-[300px] w-auto rounded-[14px]" />
            </figure>
            <div className="flex flex-col gap-2">
              <Caption className="text-(--k-muted)">Frost — Hugeicons, one 1.5 px stroke</Caption>
              <div className="flex flex-wrap gap-2 rounded-[20px] bg-black p-4 text-white" style={{ maxWidth: 420 }}>
                {[IconConsole, IconCockpit, IconLab, IconField, IconCall, IconComponents, IconGuide, IconClose, IconWave, IconCheck, IconUser, IconJob, IconEquipment, IconHistory, IconClock, IconPin, IconThermometer, IconSnow].map((I, i) => (
                  <span key={i} className="flex size-[42px] items-center justify-center rounded-full"><I size={22} /></span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <h2>Not compared to a reference yet (step 2)</h2>
          <p className="max-w-3xl text-(--k-muted)">TranscriptView, UploadRow (R7), StatCounters (R6), NeuralNetCanvas and MoneyFlow (R5), AccuracyChart, AutomationGauge, DenseTable, PlanningGrid, CameraCaptureButton, VoiceNoteButton. They already use the light theme and English labels, but their layout has not been rebuilt from a reference crop.</p>
        </section>
      </Page>
    </DesignShell>
  );
}

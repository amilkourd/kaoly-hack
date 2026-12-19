"use client";
import { useState } from "react";
import {
  ContextChips,
  DiagnosisStages,
  GlassPanel,
  IconChat,
  IconConsole,
  IconJob,
  IconTeam,
  InterventionRow,
  InterventionTimeline,
  KpiTile,
  MediaCard,
  Notice,
  OpsMap,
  Page,
  PageGrid,
  PageHeader,
  PlanningGrid,
  RoleSwitcher,
  SectionHeader,
  SiteBadge,
  Stack,
  StatusPill,
  Tabs,
  TranscriptView,
  ValidationBar,
  type InterventionStatus,
  type PlanningBlock,
} from "@kaoly/ui";
import { DesignShell } from "../_components/DesignShell";
import { FAKE_BLOCKS, FAKE_CONTEXT, FAKE_INTERVENTIONS, FAKE_POINTS, FAKE_ROLES, FAKE_ROUTE, FAKE_SLOTS, FAKE_STAGES, FAKE_TECHS, FAKE_TIMELINE, FAKE_TRANSCRIPT } from "../_fixtures/fake-data";

const MAPBOX = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

export default function BureauMock() {
  const [role, setRole] = useState("paris");
  const [selected, setSelected] = useState("f1");
  const [statuses, setStatuses] = useState<Record<string, InterventionStatus>>({});
  const [blocks, setBlocks] = useState<PlanningBlock[]>(FAKE_BLOCKS);
  const [tab, setTab] = useState("conversation");
  const [lastAction, setLastAction] = useState<string | null>(null);

  const list = FAKE_INTERVENTIONS.map((i) => ({ ...i, status: statuses[i.id] ?? i.status }));
  const cur = list.find((i) => i.id === selected) ?? list[0];
  const decide = (s: InterventionStatus, label: string) => {
    setStatuses((m) => ({ ...m, [cur.id]: s }));
    setLastAction(`${label} — local state of the mockup, nothing is saved.`);
  };
  const todo = list.filter((i) => i.status === "a_valider" || i.status === "nouveau").length;
  const first = cur.id === "f1";

  return (
    <DesignShell active="bureau" refs="R2 shell, R3 figures, R1 timeline + route, R6 ✕ / wave / ✓, R4 tabs + media">
      <Page>
        <PageHeader
          title="Office console"
          subtitle="Wednesday 2 December 2026 · Paris and Lyon in one queue"
          status="Live · last update 14:02"
          actions={<RoleSwitcher roles={FAKE_ROLES} value={role} onChange={setRole} />}
        />

        <PageGrid columns="4">
          <KpiTile label="To validate" value={String(todo)} period="New requests from Kelvin" />
          <KpiTile label="In progress" value={String(list.filter((i) => i.status === "en_cours").length)} period="Paris + Lyon" />
          <KpiTile label="Average arrival" value="20" unit="min" period="Today" />
          <KpiTile label="Late on site" value="1" delta="+1" higherIsBetter={false} period="vs yesterday" alert="Over 45 min" />
        </PageGrid>

        <PageGrid columns="console">
          <Stack>
            <SectionHeader icon={<IconConsole size={17} />} title="Incoming requests" hint={`${list.length} today`} />
            <div className="flex flex-col gap-px">
              {list.map((i) => (
                <InterventionRow key={i.id} {...i} predictedFault={`Possible cause · ${i.predictedFault}`} selected={i.id === cur.id} onSelect={() => setSelected(i.id)} />
              ))}
            </div>
          </Stack>

          <Stack>
            <SectionHeader icon={<IconJob size={17} />} title="Request" aside={<><SiteBadge site={cur.site} /><StatusPill status={cur.status} /></>} />
            <GlassPanel>
              <div className="font-display text-[24px] leading-[1.15] font-medium tracking-[-0.01em]">{cur.client}</div>
              <p className="mt-1.5 text-(--k-muted)">{cur.address} · {cur.equipment}</p>
              <DiagnosisStages
                className="mt-6"
                report={first ? FAKE_STAGES.report : null}
                possibleCause={{ label: cur.predictedFault, confidence: cur.confidence, note: first ? FAKE_STAGES.possibleCause.note : undefined }}
                confirmed={cur.status === "termine" ? { label: cur.predictedFault, note: "Technician report filed at 10:52." } : null}
              />
              <ValidationBar
                className="mt-7"
                shortcuts
                model={typeof cur.confidence === "number" ? { decision: cur.confidence >= 0.6 ? "valider" : "refuser", confidence: cur.confidence } : null}
                onValidate={() => decide("planifie", "Approved")}
                onEdit={() => decide("a_valider", "Edit by voice")}
                onReject={() => decide("probleme", "Rejected")}
              />
              {lastAction && <Notice className="mt-2 text-center">{lastAction}</Notice>}
            </GlassPanel>
            <ContextChips chips={FAKE_CONTEXT} />
          </Stack>

          <Stack>
            <SectionHeader icon={<IconTeam size={17} />} title="Technician on the way" hint="Tech. P-03" />
            <InterventionTimeline
              steps={FAKE_TIMELINE}
              eta={{ value: FAKE_ROUTE.eta.value, unit: FAKE_ROUTE.eta.unit }}
              aside={<OpsMap variant="bare" focus="route" points={[]} route={FAKE_ROUTE} mapboxToken={MAPBOX} />}
            />
            <SectionHeader icon={<IconChat size={17} />} title="Conversation and media" />
            <Tabs
              aria-label="Conversation and media"
              value={tab}
              onChange={setTab}
              items={[
                { id: "conversation", label: "Conversation", content: <TranscriptView items={FAKE_TRANSCRIPT} /> },
                {
                  id: "video",
                  label: "Field video",
                  content: (
                    <MediaCard
                      title="Technician video"
                      subtitle="Attached to the report automatically"
                      poster="/brand/glacier-1600.webp"
                      alt="Brand image used as a stand-in for field media"
                      badge={{ value: "−8°C", label: "Temperature", caption: "Measured on site" }}
                      chips={FAKE_CONTEXT}
                    />
                  ),
                },
              ]}
            />
          </Stack>
        </PageGrid>

        <Stack>
          <SectionHeader title="Operations map" hint="Paris and Lyon" />
          <OpsMap points={FAKE_POINTS} route={FAKE_ROUTE} mapboxToken={MAPBOX} selectedId={cur.id} onSelect={(id) => FAKE_INTERVENTIONS.some((i) => i.id === id) && setSelected(id)} height={320} />
        </Stack>

        <Stack>
          <SectionHeader title="Technician planning" hint="Drag a block to move it (mockup: local state only)" />
          <PlanningGrid
            technicians={FAKE_TECHS}
            slots={FAKE_SLOTS}
            blocks={blocks}
            onMove={(id, tech, start) => setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, technicianId: tech, start: Math.min(start, FAKE_SLOTS.length - b.span) } : b)))}
          />
        </Stack>

        <PageGrid columns="2">
          <GlassPanel>
            <SectionHeader title="Empty state" />
            <Notice className="mt-3">No request waiting. Kelvin answers the calls; new requests appear here live.</Notice>
          </GlassPanel>
          <GlassPanel>
            <SectionHeader title="Error state" />
            <Notice tone="danger" className="mt-3">Live connection lost · last update 14:02 · decisions are disabled.</Notice>
          </GlassPanel>
        </PageGrid>
      </Page>
    </DesignShell>
  );
}

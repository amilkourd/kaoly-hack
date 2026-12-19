"use client";
import { useState } from "react";
import {
  DiagnosisStages,
  GlassPanel,
  IconChat,
  IconConsole,
  IconJob,
  IconMap,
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
    setLastAction(label);
  };
  const todo = list.filter((i) => i.status === "a_valider" || i.status === "nouveau").length;
  const first = cur.id === "f1";

  return (
    <DesignShell active="bureau" refs="R1, R2, R3, R4, R6">
      <Page>
        <PageHeader
          title="Office console"
          subtitle="Wednesday 2 December"
          actions={<RoleSwitcher roles={FAKE_ROLES} value={role} onChange={setRole} />}
        />

        <PageGrid columns="4">
          <KpiTile label="To validate" value={String(todo)} />
          <KpiTile label="In progress" value={String(list.filter((i) => i.status === "en_cours").length)} />
          <KpiTile label="Average arrival" value="20" unit="min" />
          <KpiTile label="Late on site" value="1" delta="+1" higherIsBetter={false} alert="Over 45 minutes late" />
        </PageGrid>

        <PageGrid columns="console">
          <Stack>
            <SectionHeader icon={<IconConsole size={17} />} title="Requests" />
            <div className="flex flex-col gap-px overflow-hidden rounded-[20px] shadow-(--k-shadow)">
              {list.map((i) => (
                <InterventionRow key={i.id} {...i} predictedFault={`Possible cause · ${i.predictedFault}`} selected={i.id === cur.id} onSelect={() => setSelected(i.id)} />
              ))}
            </div>
          </Stack>

          <Stack>
            <SectionHeader icon={<IconJob size={17} />} title="Request" aside={<><SiteBadge site={cur.site} /><StatusPill status={cur.status} /></>} />
            <GlassPanel>
              <div className="font-display text-[24px] leading-[1.15] font-medium tracking-[-0.01em]">{cur.client}</div>
              <p className="mt-1.5 text-[16px] text-(--k-muted)">{cur.equipment}, {cur.address}</p>
              <DiagnosisStages
                className="mt-6"
                report={first ? FAKE_STAGES.report : null}
                possibleCause={{ label: cur.predictedFault, confidence: cur.confidence }}
                confirmed={cur.status === "termine" ? { label: cur.predictedFault } : null}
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
          </Stack>

          <Stack>
            <SectionHeader icon={<IconTeam size={17} />} title="On the way" />
            <InterventionTimeline
              steps={FAKE_TIMELINE}
              eta={{ value: FAKE_ROUTE.eta.value, unit: FAKE_ROUTE.eta.unit }}
              aside={<OpsMap variant="bare" focus="route" points={[]} route={FAKE_ROUTE} mapboxToken={MAPBOX} />}
            />
                      </Stack>
        </PageGrid>

        <PageGrid columns="sidebar" className="xl:grid-cols-[minmax(0,1fr)_minmax(380px,0.62fr)]!">
          <Stack>
            <SectionHeader icon={<IconMap size={17} />} title="Map" />
            <OpsMap points={FAKE_POINTS} route={FAKE_ROUTE} mapboxToken={MAPBOX} selectedId={cur.id} onSelect={(id) => FAKE_INTERVENTIONS.some((i) => i.id === id) && setSelected(id)} height={420} />
          </Stack>
          <Stack>
            <SectionHeader icon={<IconChat size={17} />} title="Conversation" />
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
                      subtitle="Paris 11e"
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
          <SectionHeader icon={<IconTeam size={17} />} title="Planning" />
          <PlanningGrid
            technicians={FAKE_TECHS}
            slots={FAKE_SLOTS}
            blocks={blocks}
            onMove={(id, tech, start) => setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, technicianId: tech, start: Math.min(start, FAKE_SLOTS.length - b.span) } : b)))}
          />
        </Stack>

      </Page>
    </DesignShell>
  );
}

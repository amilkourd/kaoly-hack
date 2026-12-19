"use client";
import { useState } from "react";
import {
  DiagnosisStages,
  GlassPanel,
  IconConsole,
  IconJob,
  IconTeam,
  InterventionRow,
  InterventionTimeline,
  KpiTile,
  Notice,
  OpsMap,
  Page,
  PageGrid,
  PageHeader,
  PlanningGrid,
  RoleSwitcher,
  RowList,
  SectionHeader,
  Stack,
  StatusPill,
  ValidationBar,
  type InterventionStatus,
  type PlanningBlock,
} from "@kaoly/ui";
import { DesignShell } from "../_components/DesignShell";
import { FAKE_BLOCKS, FAKE_INTERVENTIONS, FAKE_ROLES, FAKE_ROUTE, FAKE_SLOTS, FAKE_STAGES, FAKE_TECHS, FAKE_TIMELINE } from "../_fixtures/fake-data";

const MAPBOX = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

/** Console : ce qui attend une décision, la demande ouverte, le technicien en route, le planning. Rien d'autre. */
export default function BureauMock() {
  const [role, setRole] = useState("paris");
  const [selected, setSelected] = useState("f1");
  const [statuses, setStatuses] = useState<Record<string, InterventionStatus>>({});
  const [blocks, setBlocks] = useState<PlanningBlock[]>(FAKE_BLOCKS);
  const [lastAction, setLastAction] = useState<string | null>(null);

  const list = FAKE_INTERVENTIONS.map((i) => ({ ...i, status: statuses[i.id] ?? i.status }));
  const cur = list.find((i) => i.id === selected) ?? list[0];
  const decide = (s: InterventionStatus, label: string) => {
    setStatuses((m) => ({ ...m, [cur.id]: s }));
    setLastAction(label);
  };
  const count = (s: InterventionStatus) => String(list.filter((i) => i.status === s).length);

  return (
    <DesignShell active="bureau" refs="R1, R2, R3, R4, R6">
      <Page>
        <PageHeader
          title="Office console"
          subtitle="Wednesday 2 December"
          actions={<RoleSwitcher roles={FAKE_ROLES} value={role} onChange={setRole} />}
        />

        <PageGrid columns="3">
          <KpiTile label="To validate" value={count("a_valider")} />
          <KpiTile label="To schedule" value={count("nouveau")} />
          <KpiTile label="Issues" value={count("probleme")} />
        </PageGrid>

        <PageGrid columns="console">
          <Stack>
            <SectionHeader icon={<IconConsole size={17} />} title="Requests" />
            <RowList aria-label="Requests">
              {list.map((i) => (
                <InterventionRow key={i.id} {...i} selected={i.id === cur.id} onSelect={() => setSelected(i.id)} />
              ))}
            </RowList>
          </Stack>

          <Stack>
            <SectionHeader icon={<IconJob size={17} />} title="Request" aside={<StatusPill status={cur.status} />} />
            <GlassPanel>
              <div className="font-display text-[24px] leading-[1.15] font-medium tracking-[-0.01em]">{cur.client}</div>
              <p className="mt-1.5 text-[16px] text-(--k-muted)">{cur.equipment}, {cur.address}</p>
              <DiagnosisStages
                className="mt-6"
                report={cur.id === "f1" ? FAKE_STAGES.report : null}
                possibleCause={{ label: cur.predictedFault, confidence: cur.confidence }}
                confirmed={cur.status === "termine" ? { label: cur.predictedFault } : null}
              />
              <ValidationBar
                className="mt-7"
                shortcuts
                model={null}
                onValidate={() => decide("planifie", "Approved")}
                onEdit={() => decide("a_valider", "Edit by voice")}
                onReject={() => decide("probleme", "Rejected")}
              />
              {lastAction && <Notice className="mt-3 text-center">{lastAction}</Notice>}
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

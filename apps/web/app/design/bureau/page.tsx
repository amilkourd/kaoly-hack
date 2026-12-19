"use client";
import { useState } from "react";
import {
  AskAnswer,
  AskField,
  DiagnosisStages,
  FileCard,
  IconClose,
  IconInvoice,
  IconVideo,
  InterventionRow,
  InterventionTimeline,
  Notice,
  OpsMap,
  Panel,
  RoleSwitcher,
  RouteCard,
  RowList,
  StatusPill,
  ValidationBar,
  type InterventionStatus,
} from "@kaoly/ui";
import { DesignShell } from "../_components/DesignShell";
import { MockBanner } from "../_components/MockBanner";
import { FAKE_ASK, fakeAsk, FAKE_FILES, FAKE_INTERVENTIONS, FAKE_ON_THE_WAY, FAKE_PROGRESS, FAKE_ROLES, FAKE_ROUTE, FAKE_STAGES, FAKE_TIMELINE } from "../_fixtures/fake-data";

const MAPBOX = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

/** Console d'après R8 : la barre « Ask the Brain », la pile de demandes, la fiche ouverte. Rien d'autre. */
export default function BureauMock() {
  const [role, setRole] = useState("paris");
  const [selected, setSelected] = useState("f1");
  const [statuses, setStatuses] = useState<Record<string, InterventionStatus>>({});
  const [lastAction, setLastAction] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState<string | null>(null);
  const [showRoute, setShowRoute] = useState(false);

  const list = FAKE_INTERVENTIONS.map((i) => ({ ...i, status: statuses[i.id] ?? i.status }));
  const cur = list.find((i) => i.id === selected) ?? list[0];
  const open = (id: string) => { setSelected(id); setAsked(null); setLastAction(null); setShowRoute(false); };
  const decide = (s: InterventionStatus, label: string) => {
    setStatuses((m) => ({ ...m, [cur.id]: s }));
    setLastAction(label);
  };
  const onTheWay = cur.id === FAKE_ON_THE_WAY.id;

  return (
    <DesignShell active="bureau" banner={false}>
      <div className="grid h-full min-h-0 grid-cols-[minmax(340px,400px)_minmax(0,1fr)] grid-rows-[62px_minmax(0,1fr)] gap-x-4 gap-y-3 py-6 pr-6">
        <AskField value={question} onChange={setQuestion} onSubmit={(q) => setAsked(q)} />
        <div className="flex items-center gap-3">
          <MockBanner />
          <span className="flex-1" />
          <RoleSwitcher roles={FAKE_ROLES} value={role} onChange={setRole} />
        </div>

        <RowList aria-label="Requests">
          {list.map((i) => (
            <InterventionRow
              key={i.id}
              {...i}
              selected={asked === null && i.id === cur.id}
              onSelect={() => open(i.id)}
              progress={FAKE_PROGRESS[i.id]}
              footer={i.id === FAKE_ON_THE_WAY.id ? <RouteCard {...FAKE_ON_THE_WAY} onRoute={() => { open(i.id); setShowRoute(true); }} /> : undefined}
            />
          ))}
        </RowList>

        {asked !== null ? (
          <Panel as="section" aria-label="Answer" className="flex min-h-0 flex-col gap-7 overflow-y-auto p-9!">
            <div className="flex items-center gap-3">
              <span className="truncate text-[17px] text-(--k-muted)">{asked}</span>
              <button type="button" aria-label="Close the answer" onClick={() => setAsked(null)} className="ml-auto flex size-[44px] shrink-0 items-center justify-center rounded-full border border-(--k-border) outline-none hover:bg-(--k-surface) focus-visible:ring-2 focus-visible:ring-(--k-text)/40">
                <IconClose size={20} />
              </button>
            </div>
            <AskAnswer status={fakeAsk(asked) ? "answered" : "unknown"} answer={fakeAsk(asked)?.answer} sources={fakeAsk(asked)?.sources} coverage={FAKE_ASK.coverage} />
          </Panel>
        ) : (
          <Panel as="section" aria-label="Request" className="flex min-h-0 flex-col p-9!">
            <div className="flex min-h-0 flex-1 gap-9 overflow-y-auto">
              <div className="flex min-w-0 flex-1 flex-col">
                <StatusPill status={cur.status} className="self-start" />
                <h1 className="mt-6 font-display text-[32px] leading-[1.1] font-semibold tracking-[-0.02em]">{cur.client}</h1>
                <p className="mt-2 text-[17px] text-(--k-muted)">{cur.equipment}, {cur.address}</p>
                <DiagnosisStages
                  className="mt-8"
                  report={cur.id === "f1" ? FAKE_STAGES.report : null}
                  possibleCause={{ label: cur.predictedFault, confidence: cur.confidence }}
                  confirmed={cur.status === "termine" ? { label: cur.predictedFault } : null}
                />
                {cur.status === "termine" && (
                  <div className="mt-8 flex flex-wrap gap-3">
                    {FAKE_FILES.map((f) => (
                      <FileCard key={f.id} title={f.title} meta={f.meta} icon={f.kind === "video" ? <IconVideo size={22} /> : <IconInvoice size={22} />} />
                    ))}
                  </div>
                )}
              </div>
              {(onTheWay || showRoute) && (
                <InterventionTimeline
                  className="w-[46%] max-w-[520px] shrink-0 self-start"
                  steps={FAKE_TIMELINE}
                  eta={{ value: FAKE_ROUTE.eta.value, unit: FAKE_ROUTE.eta.unit }}
                  aside={<OpsMap variant="bare" focus="route" points={[]} route={FAKE_ROUTE} mapboxToken={MAPBOX} />}
                />
              )}
            </div>
            <div className="mt-7 rounded-[24px] bg-(--k-surface) p-5">
              <ValidationBar
                shortcuts
                model={null}
                onValidate={() => decide("planifie", "Approved")}
                onEdit={() => decide("a_valider", "Edit by voice")}
                onReject={() => decide("probleme", "Rejected")}
              />
              {lastAction && <Notice className="mt-3 text-center">{lastAction}</Notice>}
            </div>
          </Panel>
        )}
      </div>
    </DesignShell>
  );
}

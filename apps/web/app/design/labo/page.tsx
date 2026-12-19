"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { AccuracyChart, AskBar, AutomationGauge, Page, PageGrid, PageHeader, SectionHeader, Stack, TrainingStatus, type AccuracyPoint, type AskStatus } from "@kaoly/ui";
import { DesignShell } from "../_components/DesignShell";
import { MockBanner } from "../_components/MockBanner";
import { FAKE_ASK, fakeAsk, FAKE_AUTOMATION } from "../_fixtures/fake-data";
import { ToyNet, makeToyDataset } from "../_fixtures/toy-trainer";

const EPOCHS = 60;

/** Brain : la question d'abord ; dessous, l'entraînement (un vrai mini-réseau, sur un jeu factice) sans décor. */
export default function BrainMock() {
  const data = useMemo(() => makeToyDataset(), []);
  const netRef = useRef<ToyNet | null>(null);
  const [curve, setCurve] = useState<AccuracyPoint[]>([]);
  const [epoch, setEpoch] = useState(0);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [question, setQuestion] = useState("");
  const [status, setStatus] = useState<AskStatus>("idle");
  const [asked, setAsked] = useState("");

  // Une vraie époque de calcul par image : la barre suit l'époque courante.
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = 0;
    const tick = (t: number) => {
      const net = netRef.current;
      if (!net) return;
      if (t - last > 90) {
        last = t;
        const r = net.trainEpoch(data.X, data.Y);
        setEpoch(net.epoch);
        setAccuracy(r.accuracy);
        setCurve((c) => [...c, { x: net.epoch, accuracy: r.accuracy }]);
        if (net.epoch >= EPOCHS) { setRunning(false); return; }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, data]);

  const retrain = () => {
    netRef.current = new ToyNet(undefined, Math.floor(Math.random() * 1e6));
    setCurve([]);
    setEpoch(0);
    setAccuracy(null);
    setRunning(true);
  };

  return (
    <DesignShell active="labo" banner={false}>
      <Page>
        <PageHeader title="Brain" actions={<MockBanner />} />
        <AskBar
          value={question}
          onChange={(v) => { setQuestion(v); if (!v) setStatus("idle"); }}
          onSubmit={(q) => { setAsked(q); setStatus(fakeAsk(q) ? "answered" : "unknown"); }}
          status={status}
          answer={fakeAsk(asked)?.answer}
          sources={fakeAsk(asked)?.sources}
          suggestions={FAKE_ASK.suggestions}
          coverage={FAKE_ASK.coverage}
        />
        <PageGrid columns="3">
          <Stack>
            <SectionHeader title="Training" aside={<button type="button" onClick={retrain} disabled={running} className="h-[40px] rounded-full bg-(--k-rail) px-5 text-[15px] font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-(--k-text)/40 focus-visible:ring-offset-2 disabled:opacity-30">Retrain</button>} />
            <TrainingStatus label="Accuracy" value={accuracy === null ? "–" : Math.round(accuracy * 100)} unit={accuracy === null ? undefined : "%"} progress={epoch / EPOCHS} />
          </Stack>
          <Stack>
            <SectionHeader title="Accuracy per round" />
            <AccuracyChart points={curve} xLabel="round" threshold={0.9} />
          </Stack>
          <Stack>
            <SectionHeader title="Ready to automate" />
            <AutomationGauge tasks={FAKE_AUTOMATION} threshold={0.9} />
          </Stack>
        </PageGrid>
      </Page>
    </DesignShell>
  );
}

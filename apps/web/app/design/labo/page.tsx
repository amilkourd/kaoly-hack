"use client";
import { Button } from "@heroui/react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AccuracyChart,
  AutomationGauge,
  DatasetCounter,
  NeuralNetCanvas,
  type AccuracyPoint,
  type TrainingEvent,
} from "@kaoly/ui";
import { MockBanner } from "../_components/MockBanner";
import { FAKE_AUTOMATION, FAKE_DATASET, FAKE_VERSIONS } from "../_fixtures/fake-data";
import { ToyNet, TOY_INPUTS, TOY_OUTPUTS, makeToyDataset } from "../_fixtures/toy-trainer";

const EPOCHS = 60;

export default function LaboMock() {
  const data = useMemo(() => makeToyDataset(), []);
  const netRef = useRef<ToyNet | null>(null);
  const [event, setEvent] = useState<TrainingEvent | null>(null);
  const [curve, setCurve] = useState<AccuracyPoint[]>([]);
  const [running, setRunning] = useState(false);

  // état initial : réseau non entraîné (vrais poids aléatoires)
  useEffect(() => {
    const net = new ToyNet();
    netRef.current = net;
    const acc = net.accuracy(data.X, data.Y);
    setEvent(net.event(data.X[0], NaN, acc));
  }, [data]);

  // une vraie époque de calcul par image
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let lastT = 0;
    const tick = (t: number) => {
      const net = netRef.current;
      if (!net) return;
      if (t - lastT > 90) {
        lastT = t;
        const { loss, accuracy } = net.trainEpoch(data.X, data.Y);
        setEvent(net.event(data.X[net.epoch % data.X.length], loss, accuracy));
        setCurve((c) => [...c, { x: net.epoch, accuracy }]);
        if (net.epoch >= EPOCHS) {
          setRunning(false);
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, data]);

  const retrain = () => {
    const net = new ToyNet(undefined, Math.floor(Math.random() * 1e6));
    netRef.current = net;
    setCurve([]);
    setEvent(net.event(data.X[0], NaN, net.accuracy(data.X, data.Y)));
    setRunning(true);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <MockBanner refs="TensorFlow Playground (principe), vidéos « neural network » (style), Vercel Geist (typo)" />
      <header className="flex items-center gap-4 border-b border-(--k-border) px-4 py-2.5">
        <span className="font-semibold">Labo IA</span>
        <span className="text-xs text-(--k-muted)">Chaque journée de travail rend l'entreprise un peu plus automatique</span>
        <Button className="ml-auto" variant="primary" size="sm" isDisabled={running} onPress={retrain}>
          {running ? `Entraînement… époque ${event?.epoch ?? 0}/${EPOCHS}` : "Ré-entraîner"}
        </Button>
      </header>
      <main className="grid flex-1 grid-cols-1 gap-3 p-3 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-3">
          <NeuralNetCanvas event={event} height={440} inputLabels={TOY_INPUTS} outputLabels={TOY_OUTPUTS} />
          <p className="px-1 text-[11px] text-(--k-faint)">
            Ici, un mini-réseau est réellement entraîné dans votre navigateur, sur un <b>jeu factice</b> généré pour la maquette.
            Dans l'app, le moteur TensorFlow.js de l'agent ML s'entraîne sur le dataset réel (appels, vidéos, validations anonymisés).
          </p>
          <AccuracyChart points={curve} xLabel="époque" threshold={0.9} />
        </div>
        <aside className="flex flex-col gap-3">
          <DatasetCounter total={FAKE_DATASET.reduce((s, i) => s + i.count, 0)} items={FAKE_DATASET} tag="factice" />
          <AccuracyChart points={FAKE_VERSIONS} xLabel="version du modèle" height={120} />
          <AutomationGauge tasks={FAKE_AUTOMATION} threshold={0.9} />
          <div className="rounded-xl border border-dashed border-(--k-border) p-4 text-xs text-(--k-muted)">
            <div className="mb-1 text-[10px] font-semibold tracking-wide text-(--k-planned) uppercase">Vision — pas encore fait</div>
            Prochaine étape : une agence ouverte à l'étranger avec ces modèles, quasiment sans bureau.
          </div>
        </aside>
      </main>
    </div>
  );
}

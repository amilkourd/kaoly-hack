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
import { DesignShell } from "../_components/DesignShell";
import { Zone } from "../_components/Zone";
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
    <DesignShell
      active="labo"
      title="Labo IA"
      subtitle="Chaque journée de travail rend l'entreprise un peu plus automatique"
      refs="R5 rubans, R1 lueur teal, R3 précision, R6 compteurs, R2 cartes verre"
      actions={
        <Button variant="primary" size="sm" className="rounded-full" isDisabled={running} onPress={retrain}>
          {running ? `Entraînement… époque ${event?.epoch ?? 0}/${EPOCHS}` : "Ré-entraîner"}
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-3">
          <Zone name="Réseau" note="NeuralNetCanvas plein cadre — impulsions à chaque époque">
            <NeuralNetCanvas event={event} height={440} inputLabels={TOY_INPUTS} outputLabels={TOY_OUTPUTS} />
            <p className="mt-2 px-1 text-[11px] text-(--k-faint)">
              Maquette : un mini-réseau est réellement entraîné dans votre navigateur, sur un <b>jeu factice</b>. Dans l'app : le vrai modèle 278 → 32 → 16 → 14 et ses 14 codes de panne.
            </p>
          </Zone>
          <Zone name="Précision par époque" note="AccuracyChart — R3">
            <AccuracyChart points={curve} xLabel="époque" threshold={0.9} />
          </Zone>
        </div>
        <aside className="flex flex-col gap-3">
          <Zone name="Collecté aujourd'hui" note="R6 — +1 en direct (dataset_items)">
            <DatasetCounter total={FAKE_DATASET.reduce((s, i) => s + i.count, 0)} items={FAKE_DATASET} tag="factice" />
          </Zone>
          <Zone name="Par version" note="ex. 80,1 % → 83,4 % (réels, à brancher)">
            <AccuracyChart points={FAKE_VERSIONS} xLabel="version du modèle" height={110} />
          </Zone>
          <Zone name="Mode ombre" note="AutomationGauge">
            <AutomationGauge tasks={FAKE_AUTOMATION} threshold={0.9} />
          </Zone>
          <Zone name="Ce que le modèle sait / ne sait pas">
            <p className="text-xs text-(--k-muted)">
              Entraîné sur l'Île-de-France (codes de panne réels). Lyon n'a pas de code de panne dans les données : le modèle prédit pour Lyon, il n'apprend pas encore de Lyon.
            </p>
          </Zone>
          <Zone name="Vision — pas encore fait">
            <p className="text-xs text-(--k-muted)">Une agence ouverte à l'étranger avec ces modèles, quasiment sans bureau.</p>
          </Zone>
          <Zone name="Vide / erreur">
            <p className="text-xs text-(--k-muted)">Vide : réseau gris « En attente d'un entraînement ». Erreur : « Entraînement interrompu à l'époque n » + dernière précision valide.</p>
          </Zone>
        </aside>
      </div>
    </DesignShell>
  );
}

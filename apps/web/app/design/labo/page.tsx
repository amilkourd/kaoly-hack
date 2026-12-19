"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { BrainScreen, type AskStatus } from "@kaoly/ui";
import { DesignShell } from "../_components/DesignShell";
import { FAKE_BRAIN, fakeBrain } from "../_fixtures/fake-data";
import { ToyNet, makeToyDataset } from "../_fixtures/toy-trainer";

const EPOCHS = 60;

/**
 * Maquette du Brain (concept du 19 déc.) : `BrainScreen` nourri par le jeu de démo.
 * « Retrain » lance un VRAI mini-réseau sur un jeu factice : la barre suit l'époque courante, puis la précision atteinte.
 */
export default function BrainMock() {
  const data = useMemo(() => makeToyDataset(), []);
  const netRef = useRef<ToyNet | null>(null);
  const [epoch, setEpoch] = useState(0);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [q, setQ] = useState(FAKE_BRAIN.suggestions[0]);
  const [asked, setAsked] = useState<string | null>(FAKE_BRAIN.suggestions[0]);
  const hit = asked ? fakeBrain(asked) : null;
  const status: AskStatus = asked === null ? "idle" : hit ? "answered" : "unknown";

  // Une vraie époque de calcul par image.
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
        if (net.epoch >= EPOCHS) { setRunning(false); return; }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, data]);

  const retrain = () => {
    netRef.current = new ToyNet(undefined, Math.floor(Math.random() * 1e6));
    setEpoch(0);
    setAccuracy(null);
    setRunning(true);
  };
  // Un premier entraînement réel à l'ouverture, pour que la carte montre un chiffre calculé.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { retrain(); }, []);

  return (
    <DesignShell active="labo" refs="concept-brain, R8">
      <BrainScreen
        ask={{ value: q, onChange: (v) => { setQ(v); if (!v) setAsked(null); }, onSubmit: setAsked, status, title: hit?.title, answer: hit?.answer, sources: hit?.sources, suggestions: FAKE_BRAIN.suggestions }}
        model={{
          value: accuracy === null ? null : Math.round(accuracy * 100),
          unit: "%",
          ratio: accuracy,
          caption: accuracy === null ? "not trained yet" : running ? `round ${epoch} of ${EPOCHS}` : "correct diagnoses",
          progress: running ? epoch / EPOCHS : accuracy,
          training: running,
          onRetrain: retrain,
        }}
      />
    </DesignShell>
  );
}

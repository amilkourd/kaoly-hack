/**
 * train() — vrai entraînement TensorFlow.js (navigateur ou Node).
 * Émet un TrainingEvent par époque avec les VRAIS poids et les VRAIES activations
 * du réseau sur un exemple témoin fixe. Déterministe : init seedée, ordre seedé, pas de shuffle aléatoire.
 */
import * as tf from "@tensorflow/tfjs";
import type { Dataset, ExportedModel, ModelRun, TrainingEvent, TrainOptions } from "./types";
import { buildVocab, featureNames, featurize, mulberry32, SEASONS, type FeatureMeta } from "./features";

const HIDDEN = [32, 16];
const VISIBLE_INPUTS = 16;

export type TrainResult = { run: ModelRun; model: ExportedModel };

export async function train(dataset: Dataset, opts: TrainOptions): Promise<ModelRun> {
  return (await trainFull(dataset, opts)).run;
}

export async function trainFull(dataset: Dataset, opts: TrainOptions): Promise<TrainResult> {
  const backend = opts.backend ?? "cpu";
  if (backend !== "current" && tf.getBackend() !== backend) {
    const ok = await tf.setBackend(backend);
    if (!ok) throw new Error(`backend TF.js « ${backend} » indisponible`);
  }
  await tf.ready();
  const seed = opts.seed ?? 42;
  const rnd = mulberry32(seed);
  const trainItems = dataset.items.filter((i) => i.split === "train");
  const testItems = dataset.items.filter((i) => i.split === "test");
  const labels = dataset.labels;
  const meta: FeatureMeta = {
    vocab: buildVocab(trainItems),
    equipmentTypes: [...new Set(dataset.items.map((i) => i.equipmentType))].sort(),
    seasons: SEASONS,
  };
  // Ordre d'entraînement mélangé une fois, de façon déterministe
  const order = trainItems.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const shuffled = order.map((i) => trainItems[i]);
  const enc = (items: typeof trainItems) => ({
    x: tf.tensor2d(items.map((i) => featurize(i, meta))),
    y: tf.oneHot(tf.tensor1d(items.map((i) => labels.indexOf(i.label)), "int32"), labels.length).toFloat(),
  });
  const tr = enc(shuffled);
  const te = enc(testItems);
  const inputDim = featureNames(meta).length;

  const input = tf.input({ shape: [inputDim] });
  let h: tf.SymbolicTensor = input;
  const hiddenOut: tf.SymbolicTensor[] = [];
  HIDDEN.forEach((units, k) => {
    h = tf.layers
      .dense({ units, activation: "relu", kernelInitializer: tf.initializers.glorotUniform({ seed: seed + k }) })
      .apply(h) as tf.SymbolicTensor;
    hiddenOut.push(h);
  });
  const out = tf.layers
    .dense({ units: labels.length, activation: "softmax", kernelInitializer: tf.initializers.glorotUniform({ seed: seed + 99 }) })
    .apply(h) as tf.SymbolicTensor;
  const model = tf.model({ inputs: input, outputs: out });
  const probe = tf.model({ inputs: input, outputs: [...hiddenOut, out] });
  model.compile({ optimizer: tf.train.adam(opts.learningRate ?? 0.005), loss: "categoricalCrossentropy", metrics: ["accuracy"] });

  // Exemple témoin fixe : premier item du jeu de test
  const witness = testItems[0];
  const wx = featurize(witness, meta);
  const names = featureNames(meta);
  const active = wx.map((v, i) => [v, i] as const).filter(([v]) => v !== 0).map(([, i]) => i);
  const visible = [...active, ...names.map((_, i) => i).filter((i) => !active.includes(i))].slice(0, VISIBLE_INPUTS);
  const wxT = tf.tensor2d([wx]);

  let lastLoss = NaN;
  await model.fit(tr.x, tr.y, {
    epochs: opts.epochs,
    batchSize: opts.batchSize ?? 64,
    shuffle: false,
    validationData: [te.x, te.y],
    verbose: 0,
    callbacks: {
      onEpochEnd: async (epoch, logs) => {
        lastLoss = logs?.loss ?? NaN;
        if (!opts.onEvent) return;
        const acts = (probe.predict(wxT) as tf.Tensor[]).map((t) => Array.from(t.dataSync()));
        const dense = model.layers.filter((l) => l.getClassName() === "Dense");
        const kernels = dense.map((l) => l.getWeights()[0].arraySync() as number[][]);
        const ev: TrainingEvent = {
          epoch: epoch + 1,
          totalEpochs: opts.epochs,
          loss: logs?.loss ?? NaN,
          accuracy: logs?.acc ?? logs?.accuracy ?? NaN,
          valAccuracy: logs?.val_acc ?? logs?.val_accuracy,
          layers: [{ size: visible.length, activations: visible.map((i) => wx[i]) }, ...acts.map((a) => ({ size: a.length, activations: a }))],
          weights: [visible.map((i) => kernels[0][i]), ...kernels.slice(1)],
          inputNames: visible.map((i) => names[i]),
          outputNames: labels,
        };
        await opts.onEvent(ev);
      },
    },
  });

  // Métriques finales sur le jeu de test fixe
  const predIdx = Array.from((model.predict(te.x) as tf.Tensor).argMax(-1).dataSync());
  const correct = predIdx.filter((p, i) => labels[p] === testItems[i].label).length;
  const counts = new Map<string, number>();
  for (const i of trainItems) counts.set(i.label, (counts.get(i.label) ?? 0) + 1);
  const major = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
  const baseline = testItems.filter((i) => i.label === major).length / testItems.length;

  const dense = model.layers.filter((l) => l.getClassName() === "Dense");
  const exported: ExportedModel["layers"] = dense.map((l, k) => ({
    kernel: l.getWeights()[0].arraySync() as number[][],
    bias: Array.from(l.getWeights()[1].dataSync()),
    activation: k === dense.length - 1 ? "softmax" : "relu",
  }));
  const run: ModelRun = {
    id: `run-${new Date().toISOString().replace(/[:.]/g, "-")}`,
    createdAt: new Date().toISOString(),
    epochs: opts.epochs,
    trainSize: trainItems.length,
    testSize: testItems.length,
    labels,
    testAccuracy: correct / testItems.length,
    baselineAccuracy: baseline,
    finalLoss: lastLoss,
    datasetDemo: dataset.demo,
  };
  tf.dispose([tr.x, tr.y, te.x, te.y, wxT]);
  model.dispose();
  return { run, model: { run, meta, labels, layers: exported } };
}

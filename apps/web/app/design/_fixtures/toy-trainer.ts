/**
 * Mini-réseau entraîné POUR DE VRAI dans le navigateur, mais sur un JEU FACTICE généré ici
 * (maquette /design/labo). Sert à montrer NeuralNetCanvas avec de vrais TrainingEvent
 * (activations et poids réels) en attendant le moteur TensorFlow.js de packages/ml.
 */
import type { TrainingEvent } from "@kaoly/ui";

export const TOY_INPUTS = ["T° mesurée", "Âge équip.", "Compresseur", "Givre"];
export const TOY_OUTPUTS = ["Fuite fluide", "Ventilateur", "Détendeur"];

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** Jeu factice : 3 pannes, 4 variables, règles simples + bruit. */
export function makeToyDataset(n = 240, seed = 7) {
  const r = rng(seed);
  const X: number[][] = [];
  const Y: number[] = [];
  for (let i = 0; i < n; i++) {
    const y = i % 3;
    const noise = () => (r() - 0.5) * 2.1; // classes qui se chevauchent : la précision plafonne sous 100 %
    const x =
      y === 0 ? [0.8 + noise(), 0.3 + noise(), 0.9 + noise(), -0.6 + noise()]
      : y === 1 ? [0.4 + noise(), -0.5 + noise(), -0.2 + noise(), 0.1 + noise()]
      : [0.6 + noise(), 0.2 + noise(), 0.1 + noise(), 0.9 + noise()];
    X.push(x);
    Y.push(y);
  }
  return { X, Y };
}

export class ToyNet {
  sizes: number[];
  W: number[][][];
  b: number[][];
  lr = 0.08;
  epoch = 0;
  constructor(sizes = [4, 6, 5, 3], seed = 3) {
    const r = rng(seed);
    this.sizes = sizes;
    this.W = sizes.slice(0, -1).map((n, l) => Array.from({ length: n }, () => Array.from({ length: sizes[l + 1] }, () => (r() - 0.5) * 1.2)));
    this.b = sizes.slice(1).map((n) => Array(n).fill(0));
  }
  forward(x: number[]) {
    const acts = [x];
    let a = x;
    this.W.forEach((Wl, l) => {
      const z = this.b[l].map((bj, j) => bj + a.reduce((s, ai, i) => s + ai * Wl[i][j], 0));
      if (l === this.W.length - 1) {
        const m = Math.max(...z);
        const e = z.map((v) => Math.exp(v - m));
        const s = e.reduce((p, c) => p + c, 0);
        a = e.map((v) => v / s);
      } else a = z.map(Math.tanh);
      acts.push(a);
    });
    return acts;
  }
  /** Une époque de descente de gradient (SGD), renvoie perte et précision. */
  trainEpoch(X: number[][], Y: number[]) {
    let loss = 0;
    for (let n = 0; n < X.length; n++) {
      const acts = this.forward(X[n]);
      const out = acts[acts.length - 1];
      loss += -Math.log(out[Y[n]] + 1e-9);
      let delta = out.map((o, k) => o - (k === Y[n] ? 1 : 0));
      for (let l = this.W.length - 1; l >= 0; l--) {
        const aPrev = acts[l];
        const prevDelta = aPrev.map((_, i) => this.W[l][i].reduce((s, w, j) => s + w * delta[j], 0) * (1 - aPrev[i] * aPrev[i]));
        for (let i = 0; i < aPrev.length; i++) for (let j = 0; j < delta.length; j++) this.W[l][i][j] -= this.lr * delta[j] * aPrev[i];
        for (let j = 0; j < delta.length; j++) this.b[l][j] -= this.lr * delta[j];
        delta = prevDelta;
      }
    }
    this.epoch++;
    return { loss: loss / X.length, accuracy: this.accuracy(X, Y) };
  }
  accuracy(X: number[][], Y: number[]) {
    let ok = 0;
    X.forEach((x, i) => {
      const out = this.forward(x).at(-1)!;
      if (out.indexOf(Math.max(...out)) === Y[i]) ok++;
    });
    return ok / X.length;
  }
  event(witness: number[], loss: number, accuracy: number): TrainingEvent {
    const acts = this.forward(witness);
    return {
      epoch: this.epoch,
      loss,
      accuracy,
      layers: acts.map((a) => ({ size: a.length, activations: a.map((v) => Math.abs(v)) })),
      weights: this.W.map((Wl) => Wl.map((row) => [...row])),
    };
  }
}

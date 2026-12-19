"use client";
import { useEffect, useRef } from "react";
import { tokens } from "../theme.draft";
import type { TrainingEvent } from "../types";
import { cx } from "./cx";

export type NeuralNetCanvasProps = {
  /** Dernier événement d'entraînement. null = réseau au repos (gris). */
  event: TrainingEvent | null;
  height?: number;
  /** Noms des entrées / sorties affichés à gauche et à droite (optionnel). */
  inputLabels?: string[];
  outputLabels?: string[];
  /** Nombre max de neurones dessinés par couche (les couches larges sont échantillonnées). */
  maxPerLayer?: number;
  className?: string;
};

/** Indices affichés d'une couche : tous, ou un échantillon régulier si la couche est large. */
function pick(size: number, max: number): number[] {
  if (size <= max) return Array.from({ length: size }, (_, i) => i);
  return Array.from({ length: max }, (_, k) => Math.round((k * (size - 1)) / (max - 1)));
}
/** Ligne/colonne de poids correspondant à un neurone affiché (poids complets ou déjà échantillonnés). */
function wIndex(displayPos: number, displayCount: number, layerSize: number, layerIdx: number, wDim: number) {
  if (wDim === layerSize) return layerIdx;
  if (displayCount <= 1) return 0;
  return Math.min(wDim - 1, Math.round((displayPos * (wDim - 1)) / (displayCount - 1)));
}

type Pulse = { layer: number; from: number; to: number; t: number; sign: number };

function hexToRgb(h: string) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
}

/**
 * Canvas 2D : neurones lumineux = activations, épaisseur = |poids|, couleur = signe.
 * À chaque nouvelle époque reçue, des impulsions traversent le réseau. L'animation suit les
 * événements réels : sans événement, rien ne bouge.
 */
export function NeuralNetCanvas({ event, height = 360, inputLabels, outputLabels, maxPerLayer = 18, className }: NeuralNetCanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const evRef = useRef<TrainingEvent | null>(event);
  const pulses = useRef<Pulse[]>([]);
  const lastEpoch = useRef<number | null>(null);

  useEffect(() => {
    evRef.current = event;
    if (!event || event.epoch === lastEpoch.current) return;
    lastEpoch.current = event.epoch;
    // impulsions le long des connexions les plus fortes de chaque couche
    const next: Pulse[] = [];
    event.weights.forEach((layerW, l) => {
      const all: { i: number; j: number; w: number }[] = [];
      layerW.forEach((row, i) => row.forEach((w, j) => all.push({ i, j, w })));
      all.sort((a, b) => Math.abs(b.w) - Math.abs(a.w));
      all.slice(0, 6).forEach(({ i, j, w }) => next.push({ layer: l, from: i, to: j, t: -l * 0.35, sign: Math.sign(w) }));
    });
    pulses.current = pulses.current.concat(next).slice(-120);
  }, [event]);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();
    const pos = hexToRgb(tokens.weightPos);
    const neg = hexToRgb(tokens.weightNeg);
    const glow = hexToRgb(tokens.neuronGlow);

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const dpr = window.devicePixelRatio || 1;
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (cv.width !== w * dpr || cv.height !== h * dpr) {
        cv.width = w * dpr;
        cv.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = tokens.bg;
      ctx.fillRect(0, 0, w, h);

      const ev = evRef.current;
      if (!ev || ev.layers.length === 0) {
        ctx.fillStyle = tokens.faint;
        ctx.font = `13px ${tokens.fontSans}`;
        ctx.textAlign = "center";
        ctx.fillText("En attente d'un entraînement", w / 2, h / 2);
        raf = requestAnimationFrame(draw);
        return;
      }
      const padX = 96;
      const padY = 24;
      const L = ev.layers.length;
      const idx = ev.layers.map((ly) => pick(Math.min(ly.size, ly.activations.length), maxPerLayer));
      const xs = ev.layers.map((_, l) => padX + (l * (w - 2 * padX)) / Math.max(1, L - 1));
      const ys = idx.map((ix) => ix.map((_, k) => padY + ((k + 0.5) * (h - 2 * padY)) / ix.length));
      const wAt = (l: number, a: number, b: number) => {
        const W = ev.weights[l];
        if (!W || !W.length) return 0;
        const i = wIndex(a, idx[l].length, ev.layers[l].size, idx[l][a], W.length);
        const row = W[i] ?? [];
        const j = wIndex(b, idx[l + 1].length, ev.layers[l + 1].size, idx[l + 1][b], row.length);
        return row[j] ?? 0;
      };
      let maxW = 0.0001;
      for (let l = 0; l + 1 < L; l++)
        for (let a = 0; a < idx[l].length; a++) for (let b = 0; b < idx[l + 1].length; b++) maxW = Math.max(maxW, Math.abs(wAt(l, a, b)));

      // connexions : rubans translucides (R5), épaisseur = |poids|, couleur = signe
      for (let l = 0; l + 1 < L; l++) {
        for (let a = 0; a < idx[l].length; a++) {
          for (let b = 0; b < idx[l + 1].length; b++) {
            const wt = wAt(l, a, b);
            const k = Math.abs(wt) / maxW;
            const c = wt >= 0 ? pos : neg;
            const x0 = xs[l], y0 = ys[l][a], x1 = xs[l + 1], y1 = ys[l + 1][b];
            const mx = (x0 + x1) / 2;
            ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${0.04 + k * 0.5})`;
            ctx.lineWidth = 0.3 + k * 3.2;
            ctx.beginPath();
            ctx.moveTo(x0, y0);
            ctx.bezierCurveTo(mx, y0, mx, y1, x1, y1);
            ctx.stroke();
          }
        }
      }

      // impulsions
      ctx.globalCompositeOperation = "lighter";
      pulses.current.forEach((p) => {
        p.t += dt * 1.6;
        if (p.t < 0 || p.t > 1 || p.layer + 1 >= L) return;
        const fa = idx[p.layer].indexOf(p.from);
        const tb = idx[p.layer + 1].indexOf(p.to);
        const a = fa >= 0 ? fa : p.from % idx[p.layer].length;
        const b = tb >= 0 ? tb : p.to % idx[p.layer + 1].length;
        const y0 = ys[p.layer][a];
        const y1 = ys[p.layer + 1][b];
        if (y0 === undefined || y1 === undefined) return;
        const x0 = xs[p.layer], x1 = xs[p.layer + 1];
        const t = p.t, u = 1 - t, mx = (x0 + x1) / 2;
        // point sur la courbe de Bézier
        const x = u * u * u * x0 + 3 * u * u * t * mx + 3 * u * t * t * mx + t * t * t * x1;
        const y = u * u * u * y0 + 3 * u * u * t * y0 + 3 * u * t * t * y1 + t * t * t * y1;
        const c = p.sign >= 0 ? pos : neg;
        const g = ctx.createRadialGradient(x, y, 0, x, y, 10);
        g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},0.95)`);
        g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.fill();
      });
      pulses.current = pulses.current.filter((p) => p.t <= 1);

      // neurones
      ev.layers.forEach((ly, l) => {
        const r = Math.max(3.5, Math.min(10, (h - 2 * padY) / idx[l].length / 2.8));
        idx[l].forEach((ai, k) => {
          const a = Math.max(0, Math.min(1, Math.abs(ly.activations[ai] ?? 0)));
          const x = xs[l];
          const y = ys[l][k];
          const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
          g.addColorStop(0, `rgba(${glow[0]},${glow[1]},${glow[2]},${0.1 + a * 0.6})`);
          g.addColorStop(1, `rgba(${glow[0]},${glow[1]},${glow[2]},0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = "source-over";
          ctx.fillStyle = tokens.surface2;
          ctx.strokeStyle = `rgba(${glow[0]},${glow[1]},${glow[2]},${0.25 + a * 0.75})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = `rgba(${glow[0]},${glow[1]},${glow[2]},${a})`;
          ctx.beginPath();
          ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = "lighter";
        });
      });
      ctx.globalCompositeOperation = "source-over";

      ctx.font = `10px ${tokens.fontMono}`;
      ctx.fillStyle = tokens.muted;
      ctx.textAlign = "center";
      ev.layers.forEach((ly, l) => {
        const shown = idx[l].length;
        ctx.fillText(shown < ly.size ? `${shown} / ${ly.size}` : String(ly.size), xs[l], h - 6);
      });
      const inNames = ev.inputNames ?? inputLabels;
      const outNames = ev.outputNames ?? outputLabels;
      if (inNames) {
        ctx.textAlign = "right";
        idx[0].forEach((ai, k) => {
          const name = inNames[ai] ?? inNames[k];
          if (name) ctx.fillText(name.length > 14 ? name.slice(0, 13) + "…" : name, xs[0] - 14, ys[0][k] + 3);
        });
      }
      if (outNames) {
        ctx.textAlign = "left";
        idx[L - 1].forEach((ai, k) => {
          const name = outNames[ai] ?? outNames[k];
          if (name) ctx.fillText(name, xs[L - 1] + 14, ys[L - 1][k] + 3);
        });
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [inputLabels, outputLabels, maxPerLayer]);

  return (
    <div className={cx("relative overflow-hidden rounded-(--k-radius-card) border border-(--k-border)", className)} style={{ height }}>
      <canvas ref={ref} className="block size-full" />
      {event && (
        <div className="pointer-events-none absolute top-3 left-3 flex gap-3 font-mono text-[11px] text-(--k-muted)">
          <span>époque <b className="text-(--k-text)">{event.epoch}{event.totalEpochs ? ` / ${event.totalEpochs}` : ""}</b></span>
          {Number.isFinite(event.loss) && <span>perte <b className="text-(--k-text)">{event.loss.toFixed(3)}</b></span>}
          <span>précision <b className="text-(--k-accent)">{(event.accuracy * 100).toFixed(1)} %</b></span>
          {event.valAccuracy !== undefined && <span>test <b className="text-(--k-text)">{(event.valAccuracy * 100).toFixed(1)} %</b></span>}
        </div>
      )}
    </div>
  );
}

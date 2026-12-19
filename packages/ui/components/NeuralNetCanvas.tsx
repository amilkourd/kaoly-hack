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
  className?: string;
};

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
export function NeuralNetCanvas({ event, height = 360, inputLabels, outputLabels, className }: NeuralNetCanvasProps) {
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
      const padX = 70;
      const padY = 24;
      const L = ev.layers.length;
      const xs = ev.layers.map((_, l) => padX + (l * (w - 2 * padX)) / Math.max(1, L - 1));
      const ys = ev.layers.map((ly) =>
        Array.from({ length: ly.size }, (_, i) => padY + ((i + 0.5) * (h - 2 * padY)) / ly.size),
      );
      let maxW = 0.0001;
      ev.weights.forEach((lw) => lw.forEach((r) => r.forEach((x) => (maxW = Math.max(maxW, Math.abs(x))))));

      // connexions
      ev.weights.forEach((lw, l) => {
        if (l + 1 >= L) return;
        lw.forEach((row, i) =>
          row.forEach((wt, j) => {
            const a = Math.abs(wt) / maxW;
            const c = wt >= 0 ? pos : neg;
            ctx.strokeStyle = `rgba(${c[0]},${c[1]},${c[2]},${0.08 + a * 0.55})`;
            ctx.lineWidth = 0.3 + a * 3;
            ctx.beginPath();
            ctx.moveTo(xs[l], ys[l][i]);
            ctx.lineTo(xs[l + 1], ys[l + 1][j]);
            ctx.stroke();
          }),
        );
      });

      // impulsions
      ctx.globalCompositeOperation = "lighter";
      pulses.current.forEach((p) => {
        p.t += dt * 1.6;
        if (p.t < 0 || p.t > 1 || p.layer + 1 >= L) return;
        const y0 = ys[p.layer][p.from];
        const y1 = ys[p.layer + 1][p.to];
        if (y0 === undefined || y1 === undefined) return;
        const x = xs[p.layer] + (xs[p.layer + 1] - xs[p.layer]) * p.t;
        const y = y0 + (y1 - y0) * p.t;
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
        const r = Math.max(4, Math.min(11, (h - 2 * padY) / ly.size / 2.6));
        ly.activations.forEach((act, i) => {
          const a = Math.max(0, Math.min(1, Math.abs(act)));
          const x = xs[l];
          const y = ys[l][i];
          const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2);
          g.addColorStop(0, `rgba(${glow[0]},${glow[1]},${glow[2]},${0.15 + a * 0.6})`);
          g.addColorStop(1, `rgba(${glow[0]},${glow[1]},${glow[2]},0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(x, y, r * 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = "source-over";
          ctx.fillStyle = tokens.surface2;
          ctx.strokeStyle = `rgba(${glow[0]},${glow[1]},${glow[2]},${0.3 + a * 0.7})`;
          ctx.lineWidth = 1.5;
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

      ctx.font = `11px ${tokens.fontSans}`;
      ctx.fillStyle = tokens.muted;
      if (inputLabels) {
        ctx.textAlign = "right";
        inputLabels.forEach((t, i) => ys[0][i] !== undefined && ctx.fillText(t, xs[0] - 16, ys[0][i] + 4));
      }
      if (outputLabels) {
        ctx.textAlign = "left";
        outputLabels.forEach((t, i) => ys[L - 1][i] !== undefined && ctx.fillText(t, xs[L - 1] + 16, ys[L - 1][i] + 4));
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [inputLabels, outputLabels]);

  return (
    <div className={cx("relative overflow-hidden rounded-(--k-radius-card) border border-(--k-border)", className)} style={{ height }}>
      <canvas ref={ref} className="block size-full" />
      {event && (
        <div className="pointer-events-none absolute top-3 left-3 flex gap-3 font-mono text-[11px] text-(--k-muted)">
          <span>époque <b className="text-(--k-text)">{event.epoch}</b></span>
          <span>perte <b className="text-(--k-text)">{event.loss.toFixed(3)}</b></span>
          <span>précision <b className="text-(--k-accent)">{(event.accuracy * 100).toFixed(1)} %</b></span>
        </div>
      )}
    </div>
  );
}

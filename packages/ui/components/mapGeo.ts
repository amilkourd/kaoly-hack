"use client";
import { useEffect, useRef, useState } from "react";

/** Géométrie des cartes statiques : Web Mercator normalisé (0..1), tuiles de 512 px comme l'API Mapbox Static Images. */
export type GeoBox = { w: number; s: number; e: number; n: number };
export type GeoPad = { l: number; r: number; t: number; b: number };
export type GeoView = { lng: number; lat: number; zoom: number; cx: number; cy: number; scale: number };

export const mercX = (lng: number) => (lng + 180) / 360;
export const mercY = (lat: number) => {
  const r = (lat * Math.PI) / 180;
  return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2;
};
const invY = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;

/** Cadre `box` dans la zone utile (W×H moins les marges, éventuellement asymétriques). */
export function fitBox(box: GeoBox, W: number, H: number, pad: GeoPad, maxZoom: number): GeoView {
  const dx = Math.max(mercX(box.e) - mercX(box.w), 1e-6);
  const dy = Math.max(mercY(box.s) - mercY(box.n), 1e-6);
  const uw = Math.max(40, W - pad.l - pad.r);
  const uh = Math.max(40, H - pad.t - pad.b);
  const zoom = Math.round(Math.min(maxZoom, Math.log2(uw / (dx * 512)), Math.log2(uh / (dy * 512))) * 100) / 100;
  const scale = 512 * 2 ** zoom;
  const cx = (mercX(box.w) + mercX(box.e)) / 2 - (pad.l - pad.r) / (2 * scale);
  const cy = (mercY(box.n) + mercY(box.s)) / 2 - (pad.t - pad.b) / (2 * scale);
  return { lng: cx * 360 - 180, lat: invY(cy), zoom, cx, cy, scale };
}

export const boxOf = (pts: [number, number][]): GeoBox | null => {
  if (pts.length === 0) return null;
  const lngs = pts.map((p) => p[0]);
  const lats = pts.map((p) => p[1]);
  return { w: Math.min(...lngs), e: Math.max(...lngs), s: Math.min(...lats), n: Math.max(...lats) };
};

/** Position en px d'un point [lng, lat] dans une image W×H centrée sur `v`. */
export const project = (v: GeoView, W: number, H: number) => ({
  x: (lng: number) => W / 2 + (mercX(lng) - v.cx) * v.scale,
  y: (lat: number) => H / 2 + (mercY(lat) - v.cy) * v.scale,
});

/**
 * URL d'une image Mapbox Static Images qui couvre exactement W×H px CSS autour de `v`.
 * `labelScale` > 1 demande une image plus grande à un zoom plus élevé : même cadrage, libellés et routes plus fins
 * (les cartes des références n'ont presque pas de texte). Limite de l'API : 1280 px par côté.
 */
export function staticMapUrl(token: string, style: string, v: GeoView, W: number, H: number, labelScale = 2): string {
  const m = Math.max(0.5, Math.min(labelScale, 1280 / W, 1280 / H));
  const z = Math.round((v.zoom + Math.log2(m)) * 100) / 100;
  return `https://api.mapbox.com/styles/v1/mapbox/${style}/static/${v.lng.toFixed(5)},${v.lat.toFixed(5)},${z},0/${Math.round(W * m)}x${Math.round(H * m)}?access_token=${encodeURIComponent(token)}&attribution=false&logo=false`;
}

export type MapTile = { url: string; left: number; top: number; width: number; height: number };

/**
 * Le même fond, découpé en autant d'images qu'il faut pour rester sous la limite de 1280 px de l'API tout en gardant
 * `labelScale` (grande carte nette, libellés fins). W et H sont des multiples de 32 : le découpage en 1, 2 ou 4 tombe juste.
 */
export function staticMapTiles(token: string, style: string, v: GeoView, W: number, H: number, labelScale = 2): MapTile[] {
  const split = (n: number) => { const k = Math.ceil((n * labelScale) / 1280); return k <= 1 ? 1 : k <= 2 ? 2 : 4; };
  const nx = split(W);
  const ny = split(H);
  const tw = W / nx;
  const th = H / ny;
  const tiles: MapTile[] = [];
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const cx = v.cx + ((i + 0.5) * tw - W / 2) / v.scale;
      const cy = v.cy + ((j + 0.5) * th - H / 2) / v.scale;
      const sub: GeoView = { ...v, cx, cy, lng: cx * 360 - 180, lat: invY(cy) };
      tiles.push({ url: staticMapUrl(token, style, sub, tw, th, labelScale), left: i * tw, top: j * th, width: tw, height: th });
    }
  }
  return tiles;
}

/** Taille du conteneur, arrondie au pas supérieur (évite une nouvelle image à chaque pixel de redimensionnement). null avant la mesure. */
export function useBoxSize<T extends HTMLElement>(step = 32) {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const w = Math.ceil(el.clientWidth / step) * step;
      const h = Math.ceil(el.clientHeight / step) * step;
      if (w > 0 && h > 0) setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [step]);
  return [ref, size] as const;
}

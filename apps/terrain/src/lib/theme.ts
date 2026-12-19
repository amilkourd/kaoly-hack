// Frost — thème clair du terrain. Palette tirée de design/assets/frost-glacier.png :
// ciel bleu-gris, glace turquoise, ivoire chaud. Un seul accent (turquoise), rouge = alerte.
// À aligner sur les jetons de packages/ui quand l'agent ui-redesign les publie.
import { Platform } from 'react-native';

export const C = {
  bg: '#E9E7E1', // ivoire grisé, fond de page
  panel: '#F7F6F2', // grands panneaux arrondis (R4)
  inner: '#E4E2DB', // barre pilule de stats, puces
  ink: '#111517',
  inkSoft: '#5F676B',
  inkFaint: '#9AA0A2',
  line: 'rgba(17,21,23,0.08)',
  accent: '#178F92', // glace turquoise, foncée pour le contraste sur ivoire
  accentSoft: '#D3ECEA',
  sky: '#7E9EA7',
  alert: '#C8402F',
  viewfinder: '#0D1113',
  glass: 'rgba(16,20,22,0.42)',
  glassLine: 'rgba(255,255,255,0.16)',
  white: '#FFFFFF',
};

export const F = {
  display: 'Bricolage',
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'ui-monospace, Menlo, monospace' }) as string,
};

export const R = { panel: 40, media: 34, pill: 999 };

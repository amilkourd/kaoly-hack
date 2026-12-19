// Frost Terrain — thème sombre. Toutes les couleurs sont prélevées au pixel dans les deux références :
// R6 = design/references/terrain_carte-souvenir-refuser-voix-valider.jpg
// R4 = design/references/terrain_cartes-media-pastilles.jpg
import { Platform } from 'react-native';

export const C = {
  bg: '#020202', // R6, haut de l'écran
  bgGlow: '#333333', // R6, bas de l'écran (le fond remonte doucement vers le gris)
  stack1: '#2E2E2E', // R6, première carte empilée sous la carte
  stack2: '#222222', // R6, deuxième carte empilée
  card: '#101316', // R4, noir bleuté du châssis (#0B1014) un cran plus clair
  scrim: '#0F1A20', // R4, noir bleuté du châssis, teinté par la glace comme R6 teinte le bas de sa carte
  text: '#FFFFFF', // R6, phrase de la carte
  number: '#EEEEEE', // R6, gros chiffres
  quote: '#B6B5B3', // R6, citation à filet
  label: '#8C8C8C', // R6 (#707070), éclairci pour rester lisible
  hint: '#7A7A7A', // R6 (#5A5A5A), éclairci pour rester lisible
  glass: 'rgba(255,255,255,0.17)', // R6, verre des trois boutons
  glassPressed: 'rgba(255,255,255,0.30)',
  glassLine: 'rgba(255,255,255,0.13)',
  glassDark: 'rgba(16,24,32,0.62)', // R6, pastille « Meeting » (#344654 sur l'image)
  bar: 'rgba(255,255,255,0.12)', // R6, barre d'onglets (#3F3F3F sur le fond)
  barActive: 'rgba(255,255,255,0.11)', // R6, onglet actif (#50514F)
  tabIdle: '#969696', // R6, libellé d'onglet inactif
  accent: '#D9A462', // R6, ambre de l'onglet actif (#D19E5F)
  thumbLine: '#807C77', // R4, liseré de la vignette active
  sheet: '#121214',
  tile: '#1E1F22',
  rec: '#FF5A4D',
  testDot: '#FF7A59',
};

export const F = {
  display: 'Bricolage',
  mono: Platform.select({ ios: 'Menlo', android: 'monospace', default: 'ui-monospace, Menlo, monospace' }) as string,
};

// R6 : carte 218 px de large sur un écran de 250 px → rayon ≈ 42 pt ; boutons 55 pt ; barre 66 pt.
export const R = { card: 44, button: 28, bar: 33, tile: 26, thumb: 18, pill: 999 };
export const S = { side: 26, button: 56, bar: 66 };

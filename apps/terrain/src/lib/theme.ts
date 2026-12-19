// Frost Terrain — thème sombre. Couleurs prélevées au pixel et mesures reportées depuis les deux références :
// R6 = design/references/terrain_carte-souvenir-refuser-voix-valider.jpg (écran de 250 px de large → 402 pt, ×1,608)
// R4 = design/references/terrain_cartes-media-pastilles.jpg

export const C = {
  bg: '#020202', // R6, haut de l'écran
  bgGlow: '#333333', // R6, bas de l'écran (le fond remonte doucement vers le gris)
  stack1: '#3A3A3A', // R6, première carte empilée (#2E2E2E une fois dans l'ombre de la carte)
  stack2: '#2B2B2B', // R6, deuxième carte empilée (#222222 une fois dans l'ombre)
  card: '#101316', // R4, noir bleuté du châssis (#0B1014) un cran plus clair
  scrim: '#0F1A20', // R4, noir bleuté du châssis, teinté par la glace comme R6 teinte le bas de sa carte
  text: '#FFFFFF', // R6, phrase de la carte
  number: '#EEEEEE', // R6, gros chiffres
  quote: '#B6B5B3', // R6, citation à filet
  pillText: '#CFDCE4', // R6, texte de la pastille « Meeting »
  label: '#7E7E7E', // R6, mot sous chaque chiffre (#707070)
  hint: '#6A6A6A', // R6, ligne d'aide (#5A5A5A), un cran plus claire pour rester lisible
  glass: 'rgba(255,255,255,0.08)', // R6, voile clair posé sur le flou des trois boutons
  glassPressed: 'rgba(255,255,255,0.30)',
  glassLine: 'rgba(255,255,255,0.10)',
  glassDark: 'rgba(16,24,32,0.34)', // R6, voile de la pastille « Meeting » (#344654 sur l'image), posé sur le flou
  bar: 'rgba(255,255,255,0.10)', // R6, voile de la barre d'onglets (#3F3F3F sur le fond), posé sur le flou
  barActive: 'rgba(255,255,255,0.11)', // R6, onglet actif (#50514F)
  tabIdle: '#C9C9C9', // R6, icône d'onglet inactive
  accent: '#D9A462', // R6, ambre de l'onglet actif (#D19E5F)
  thumbLine: '#807C77', // R4, liseré de la vignette active
  sheet: '#121214',
  tile: '#1E1F22',
  rec: '#FF5A4D',
  testDot: '#FF7A59',
};

// R6 : une grotesque neutre en graisse moyenne pour le texte, une mono fine pour les chiffres (Geist / Geist Mono, OFL).
export const F = {
  text: 'Geist-Regular',
  medium: 'Geist-Medium',
  semibold: 'Geist-SemiBold',
  mono: 'GeistMono-Light',
  monoRegular: 'GeistMono-Regular',
};

// Mesures de R6 en points.
export const R = { card: 44, button: 27.5, bar: 32, tile: 26, thumb: 18, pill: 999 };
export const S = {
  side: 26, // marge de la carte
  cardRatio: 1.255, // carte 350 × 439
  inset: 23, // retrait du texte et des boutons dans la carte
  button: 55, // hauteur des trois boutons
  buttonSmall: 68, // largeur du bouton du milieu
  bar: 64, // hauteur de la pilule d'onglets et du bouton rond
  tab: 82, // largeur d'un onglet
};

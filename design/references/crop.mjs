import sharp from "sharp";
import path from "node:path";
const root = process.argv[2];
const R = (f) => path.join(root, "design/references", f);
const out = (f) => path.join(root, "design/references/crops", f);
const jobs = [
  // [src, name, left, top, width, height, scale]
  ["bureau_widget-trajet-timeline-teal.jpg", "r1-carte-trajet.png", 170, 118, 396, 500, 2],
  ["bureau_widget-trajet-timeline-teal.jpg", "r1-timeline.png", 180, 128, 230, 480, 2],
  ["general_rail-noir-cartes-verre-fond-trame.jpg", "r2-coque.png", 250, 0, 486, 1308, 1],
  ["general_rail-noir-cartes-verre-fond-trame.jpg", "r2-rail-haut.png", 276, 16, 80, 340, 3],
  ["general_rail-noir-cartes-verre-fond-trame.jpg", "r2-rail-bas.png", 276, 1120, 80, 180, 3],
  ["general_rail-noir-cartes-verre-fond-trame.jpg", "r2-carte-verre.png", 630, 500, 106, 270, 3],
  ["general_widget-gros-chiffres-trace-jaune.jpg", "r3-widget.png", 176, 136, 384, 464, 2],
  ["general_widget-gros-chiffres-trace-jaune.jpg", "r3-gros-chiffre.png", 196, 160, 200, 120, 3],
  ["general_widget-gros-chiffres-trace-jaune.jpg", "r3-arrivee.png", 196, 466, 344, 116, 3],
  ["terrain_cartes-media-pastilles.jpg", "r4-carte-media.png", 150, 276, 436, 500, 2],
  ["terrain_cartes-media-pastilles.jpg", "r4-pastille.png", 286, 288, 164, 62, 4],
  ["terrain_cartes-media-pastilles.jpg", "r4-barre-stats.png", 170, 620, 396, 140, 3],
  ["terrain_cartes-media-pastilles.jpg", "r4-segmente.png", 236, 784, 266, 64, 4],
  ["terrain_cartes-media-pastilles.jpg", "r4-entete.png", 150, 130, 436, 140, 2],
  ["terrain_carte-souvenir-refuser-voix-valider.jpg", "r6-carte.png", 244, 196, 248, 320, 3],
  ["terrain_carte-souvenir-refuser-voix-valider.jpg", "r6-barre-validation.png", 262, 432, 212, 56, 4],
  ["terrain_carte-souvenir-refuser-voix-valider.jpg", "r6-compteurs.png", 262, 134, 212, 56, 4],
  ["terrain_carte-souvenir-refuser-voix-valider.jpg", "r6-navigation.png", 248, 566, 240, 64, 4],
  // R8 — fait foi pour le web (dashboard, cartes blanches, rail de ronds)
  ["dashboard_cartes-blanches-rail-ronds.png", "r8-coque.png", 280, 134, 920, 1214, 1],
  ["dashboard_cartes-blanches-rail-ronds.png", "r8-rail.png", 296, 150, 104, 1180, 1],
  ["dashboard_cartes-blanches-rail-ronds.png", "r8-recherche.png", 410, 158, 380, 86, 2],
  ["dashboard_cartes-blanches-rail-ronds.png", "r8-cartes.png", 408, 646, 380, 526, 2],
  ["dashboard_cartes-blanches-rail-ronds.png", "r8-mini-carte.png", 408, 238, 380, 420, 2],
  ["dashboard_cartes-blanches-rail-ronds.png", "r8-fiche.png", 790, 240, 410, 1090, 1],
];
for (const [src, name, left, top, width, height, s] of jobs) {
  await sharp(R(src)).extract({ left, top, width, height }).resize(width * s, height * s, { kernel: "lanczos3" }).png().toFile(out(name));
}
// glacier: logo zoom
await sharp(path.join(root, "design/assets/frost-glacier.png")).extract({ left: 120, top: 20, width: 150, height: 60 }).resize(1200, 480, { kernel: "lanczos3" }).png().toFile("/tmp/frost/logo-zoom.png");
await sharp(path.join(root, "design/assets/frost-glacier.png")).extract({ left: 126, top: 26, width: 48, height: 48 }).resize(960, 960, { kernel: "lanczos3" }).png().toFile("/tmp/frost/symbol-zoom.png");
// colour samples
async function px(file, pts) {
  const img = sharp(file).removeAlpha().raw();
  const { data, info } = await img.toBuffer({ resolveWithObject: true });
  for (const [label, x, y] of pts) {
    const i = (y * info.width + x) * info.channels;
    const hex = "#" + [data[i], data[i + 1], data[i + 2]].map((v) => v.toString(16).padStart(2, "0")).join("");
    console.log(path.basename(file).slice(0, 18), label.padEnd(22), hex);
  }
}
await px(path.join(root, "design/assets/frost-glacier.png"), [["ciel haut", 800, 100], ["ciel milieu", 800, 450], ["ciel bas", 1200, 800], ["glace claire", 100, 720], ["glace 2", 200, 800], ["glace sombre", 60, 760], ["ivoire", 60, 640], ["ivoire 2", 250, 715], ["eau", 800, 893]]);
await px(R("terrain_cartes-media-pastilles.jpg"), [["carte claire", 200, 650], ["barre pilule", 200, 722], ["titre encre", 300, 643], ["segment fond", 400, 815], ["segment actif", 270, 815], ["pastille noire", 300, 300], ["fond tel", 160, 200], ["2e carte", 200, 800], ["vignette interne", 500, 880],["texte gris", 316, 672], ["stat texte", 260, 723]]);
await px(R("bureau_widget-trajet-timeline-teal.jpg"), [["carte", 220, 500], ["fond", 50, 50], ["teal", 470, 400], ["anneau", 233, 187], ["route", 520, 200], ["noeud eteint", 241, 443]]);
await px(R("general_widget-gros-chiffres-trace-jaune.jpg"), [["carte", 300, 420], ["jaune", 368, 300], ["rouge", 472, 538], ["libelle", 222, 191]]);
await px(R("general_rail-noir-cartes-verre-fond-trame.jpg"), [["rail", 310, 600], ["actif rond", 296, 108], ["ciel", 500, 150], ["verre", 660, 650], ["nuage", 500, 800], ["carte noire", 660, 400], ["fond ext", 100, 100]]);
await px(R("terrain_carte-souvenir-refuser-voix-valider.jpg"), [["tel", 300, 540], ["pilule verre", 290, 460], ["nav verre", 270, 598], ["nav actif", 318, 598]]);

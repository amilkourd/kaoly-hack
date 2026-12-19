// Génère les SVG du logo Frost : symbole dessiné d'après design/assets/frost-glacier.png (8 rayons, deux flèches
// convergentes décalées + deux rayons libres), mot « frost » en Inter SemiBold (OFL) converti en tracés.
// Dépendances hors repo : opentype.js, @fontsource/inter. Usage : node build-logo.mjs <racine du repo>
import opentype from "opentype.js";
import fs from "node:fs";
import path from "node:path";
const root = process.argv[2];
const out = path.join(root, "design/assets/logo");
fs.mkdirSync(out, { recursive: true });
const buf = fs.readFileSync("node_modules/@fontsource/inter/files/inter-latin-600-normal.woff");
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const SYMBOL = "M25.3 7.8V22.4H40.1M25.3 22.4 37.3 10.4M22.7 40.2V25.6H7.9M22.7 25.6 10.7 37.6M11 11l6.8 6.8M37 37l-6.8-6.8";
const STROKE = 3.2;
const size = 36, x0 = 47.6, baseline = 39;
const p = font.getPath("frost", x0, baseline, size, { kerning: true });
const bb = p.getBoundingBox();
const word = p.toPathData(2);
const W = Math.ceil(bb.x2 + 4);
const symbolSvg = (c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none"><path d="${SYMBOL}" stroke="${c}" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round"/></svg>\n`;
const logoSvg = (c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 48" fill="none"><title>frost</title><path d="${SYMBOL}" stroke="${c}" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round"/><path d="${word}" fill="${c}"/></svg>\n`;
const INK = "#111a1e";
fs.writeFileSync(path.join(out, "frost-symbol-white.svg"), symbolSvg("#ffffff"));
fs.writeFileSync(path.join(out, "frost-symbol-ink.svg"), symbolSvg(INK));
fs.writeFileSync(path.join(out, "frost-logo-white.svg"), logoSvg("#ffffff"));
fs.writeFileSync(path.join(out, "frost-logo-ink.svg"), logoSvg(INK));
// Favicon : symbole blanc sur pastille encre (lisible à 16 px, trait épaissi).
fs.writeFileSync(path.join(root, "apps/web/app/icon.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none"><rect width="48" height="48" rx="11" fill="${INK}"/><g transform="translate(24 24) scale(0.86) translate(-24 -24)"><path d="${SYMBOL}" stroke="#ffffff" stroke-width="3.9" stroke-linecap="round" stroke-linejoin="round"/></g></svg>\n`);
fs.writeFileSync(path.join(root, "packages/ui/components/logo-paths.ts"), `// Généré par design/assets/logo/build-logo.mjs — ne pas modifier à la main.\nexport const FROST_SYMBOL_PATH = "${SYMBOL}";\nexport const FROST_SYMBOL_STROKE = ${STROKE};\nexport const FROST_WORD_PATH = "${word}";\nexport const FROST_LOGO_WIDTH = ${W};\n`);
console.log("W", W, bb);

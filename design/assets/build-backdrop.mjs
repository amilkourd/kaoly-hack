// Génère les versions web du fond glacier (AVIF + WebP, plusieurs largeurs) dans apps/web/public/brand/.
// Usage (depuis la racine du repo) : node design/assets/build-backdrop.mjs
import sharp from "sharp";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(here, "frost-glacier-sans-logo-4K.png");
const out = path.join(here, "../../apps/web/public/brand");
const widths = [960, 1600, 2560, 3840];
for (const w of widths) {
  const base = sharp(src).resize({ width: w });
  const a = await base.clone().avif({ quality: 55, effort: 6 }).toFile(path.join(out, `glacier-${w}.avif`));
  const b = await base.clone().webp({ quality: 80 }).toFile(path.join(out, `glacier-${w}.webp`));
  console.log(w, "avif", Math.round(a.size / 1024) + " Ko", "webp", Math.round(b.size / 1024) + " Ko");
}
// Palette : moyennes de zones (ciel) + quelques points de glace / crête / eau.
const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const hex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const avg = (x0, y0, w, h) => { const s = [0, 0, 0]; let n = 0; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const i = (y * info.width + x) * info.channels; s[0] += data[i]; s[1] += data[i + 1]; s[2] += data[i + 2]; n++; } return s.map((v) => v / n); };
const k = info.width / 2000;
for (const [l, x, y, s] of [["ciel", 1000, 400, 60], ["glace lumineuse", 520, 1010, 10], ["glace moyenne", 230, 960, 10], ["glace ombre", 150, 1000, 6], ["crevasse", 372, 1040, 4], ["crête ivoire", 60, 790, 8], ["crête ivoire 2", 470, 915, 6], ["eau", 1000, 1116, 6], ["eau gauche", 300, 1118, 5]])
  console.log(l.padEnd(18), hex(avg(Math.round(x * k), Math.round(y * k), Math.round(s * k), Math.round(s * k))));

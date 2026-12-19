#!/usr/bin/env node
/**
 * Contrôle : chaque nombre de la réponse CEO « Pourquoi la marge de Lyon est plus basse ? »
 * doit être un chiffre de docs/CLAIMS.md (§1, §3, §4, §5), arrondi compris.
 *   API=https://<preview> node packages/ml/brain/eval-claims.mjs
 */
const API = process.env.API;
if (!API) throw new Error("API=<url> requis");
// Valeurs de CLAIMS.md (tableaux « Résultat »), et leurs arrondis cités dans « À dire »
const CLAIMS = {
  "§3 coût horaire complet": [69.46, 53.93, 69, 54],
  "§3 coût horaire payé": [28.31, 28.7],
  "§3 CA SAV / heure terrain": [104, 120.2, 120],
  "§3 taux de marge directe": [28.6, 48.2, 29, 48],
  "§3 marge directe": [779415, 4759833],
  "§3 CA SAV": [2725689.77, 9883375.99],
  "§3 heures terrain": [26214, 82221],
  "§3 techniciens": [23, 55],
  "§3 coût techniciens 2 ans": [1816877, 4391722],
  "§3 coût pièces": [129398, 731821],
  "§1 délai facturation (médiane, moyenne, p90)": [15, 3, 17.3, 5, 29],
  "§5 interventions non facturées": [575, 632, 7.5, 2.8],
  "§4 utilisation, interventions / jour, techniciens": [48.1, 60.1, 48, 60, 1.58, 2.04, 1.6, 2.0, 17, 51],
};
const allowed = Object.entries(CLAIMS).flatMap(([k, vs]) => vs.map((v) => [v, k]));
const r = await fetch(`${API}/api/ask`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: "Pourquoi la marge de Lyon est plus basse ?", role: "ceo" }) });
const j = await r.json();
console.log("known:", j.known, "| sources:", (j.sources ?? []).map((s) => s.title).join(", "));
console.log("answer:", j.answer);
const text = (j.answer ?? "").replace(/\[\d+\]/g, "").replace(/(\d)[\s  ](?=\d{3}\b)/g, "$1");
const nums = [...text.matchAll(/\d+(?:[.,]\d+)?/g)].map((m) => Number(m[0].replace(",", ".")));
let bad = 0;
for (const n of nums) {
  const hit = allowed.find(([v]) => Math.abs(v - n) < 1e-6);
  console.log(`${hit ? "OK " : "KO "} ${n}${hit ? ` ← CLAIMS ${hit[1]}` : " ← absent de CLAIMS"}`);
  if (!hit) bad++;
}
console.log(`${nums.length - bad}/${nums.length} chiffres alignés sur CLAIMS`);
process.exitCode = bad ? 1 : 0;

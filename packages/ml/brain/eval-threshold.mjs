#!/usr/bin/env node
/** Mesure du seuil : similarité top-1 de match_brain_chunks pour des questions avec et sans réponse dans les données. */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
for (const l of readFileSync(join(root, ".env.local"), "utf8").split("\n")) { const m = l.match(/^([A-Z0-9_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env[process.env.EVAL_KEY ?? "SUPABASE_SERVICE_ROLE_KEY"], { auth: { persistSession: false } });
const embed = async (t) => (await (await fetch("https://ai-gateway.vercel.sh/v1/embeddings", { method: "POST", headers: { Authorization: `Bearer ${process.env.AI_GATEWAY_API_KEY}`, "content-type": "application/json" }, body: JSON.stringify({ model: process.env.BRAIN_EMBEDDING_MODEL, input: t }) })).json()).data.map((d) => d.embedding);
const WITH = [
  "la machine à glaçons fait de l'eau au lieu de glaçons",
  "chambre froide négative qui givre, que faire ?",
  "lave-vaisselle à capot qui fuit à Lyon",
  "groupe de condensation qui ne démarre plus",
  "compresseur hors service, pièce pas en stock",
  "Which repairs were done on refrigerated display cases?",
  "four mixte qui ne chauffe plus",
  "contrôle d'étanchéité fluide R404A",
];
const WITHOUT = [
  "Quel est le prix du bitcoin ?",
  "Donne-moi la recette des crêpes",
  "Qui a gagné la coupe du monde 2018 ?",
  "Quelle météo demain à Marseille ?",
  "What is the capital of Australia?",
  "Combien de salariés a Airbus ?",
  "Écris un poème sur la mer",
  "Quel est le meilleur film de 2025 ?",
];
const vecs = await embed([...WITH, ...WITHOUT]);
const out = [];
for (const [i, q] of [...WITH, ...WITHOUT].entries()) {
  const { data, error } = await sb.rpc("match_brain_chunks", { p_embedding: JSON.stringify(vecs[i]), p_match_count: 3 });
  if (error) throw error;
  out.push({ q, has: i < WITH.length, top: data?.[0]?.similarity ?? 0, title: data?.[0]?.titre?.slice(0, 60) });
}
for (const o of out) console.log(`${o.has ? "AVEC" : "SANS"}  ${o.top.toFixed(3)}  ${o.q}  →  ${o.title}`);
const minWith = Math.min(...out.filter((o) => o.has).map((o) => o.top));
const maxWithout = Math.max(...out.filter((o) => !o.has).map((o) => o.top));
console.log(`min AVEC = ${minWith.toFixed(3)} · max SANS = ${maxWithout.toFixed(3)} · seuil au milieu = ${((minWith + maxWithout) / 2).toFixed(3)}`);

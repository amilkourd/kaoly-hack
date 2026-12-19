#!/usr/bin/env node
/**
 * Indexation du Cerveau : v_brain_sources → embeddings (AI Gateway) → brain_chunks.
 *   node packages/ml/brain/index.mjs [--limit N]
 * Clés lues dans .env.local (racine du worktree), jamais affichées. Reprend là où il s'est arrêté
 * (ignore les source_id déjà présents). Ordre : colonne `priority` si elle existe (jour de démo d'abord),
 * puis du plus récent au plus ancien. Affiche la couverture réelle (v_brain_coverage).
 */
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const envFile = join(root, ".env.local");
if (existsSync(envFile)) {
  for (const l of readFileSync(envFile, "utf8").split("\n")) {
    const m = l.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!URL_?.includes("pqyybhhtsnodylnabfqv")) throw new Error("mauvais projet Supabase : refus");
const sb = createClient(URL_, process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const GW = "https://ai-gateway.vercel.sh/v1/embeddings";
const MODEL = process.env.BRAIN_EMBEDDING_MODEL ?? "openai/text-embedding-3-small";
const KEY = process.env.AI_GATEWAY_API_KEY;
if (!KEY) throw new Error("AI_GATEWAY_API_KEY manquant");
const LIMIT = Number(process.argv[process.argv.indexOf("--limit") + 1]) || Infinity;
const PAGE = 1000, BATCH = 200;

const pick = (r, ...ks) => { for (const k of ks) if (r[k] != null) return r[k]; return null; };
const norm = (r) => ({
  source_id: String(pick(r, "source_id", "id")),
  source_type: String(pick(r, "source_type", "type", "kind") ?? "intervention"),
  site: pick(r, "site"), date: pick(r, "date", "source_date", "created_at"), title: pick(r, "title", "titre"),
  content: String(pick(r, "content", "texte", "text", "contenu") ?? ""),
  intervention_id: pick(r, "intervention_id"), equipement_id: pick(r, "equipement_id"), client_id: pick(r, "client_id"),
  media_url: pick(r, "media_url", "url"),
});

async function embed(texts) {
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(GW, { method: "POST", headers: { Authorization: `Bearer ${KEY}`, "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, input: texts.map((t) => t.slice(0, 8000)) }) });
    if (r.ok) return (await r.json()).data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
    if (attempt >= 4) throw new Error(`embeddings HTTP ${r.status}`);
    await new Promise((s) => setTimeout(s, 1000 * 2 ** attempt)); // backoff réel sur erreur HTTP
  }
}

async function coverage() {
  const { data, error } = await sb.from("v_brain_coverage").select("*");
  if (error || !data) return "couverture indisponible";
  let i = 0, t = 0;
  for (const r of data) { i += Number(r.indexed ?? r.nb_indexes ?? r.indexed_count ?? 0); t += Number(r.total ?? r.nb_sources ?? r.total_count ?? 0); }
  return `${i} of ${t} texts indexed`;
}

// Déjà indexés
const done = new Set();
for (let from = 0; ; from += PAGE) {
  const { data, error } = await sb.from("brain_chunks").select("source_id").range(from, from + PAGE - 1);
  if (error) throw error;
  data.forEach((d) => done.add(d.source_id));
  if (data.length < PAGE) break;
}
console.log(`déjà indexés : ${done.size} · ${await coverage()}`);

let order = "priority";
const probe = await sb.from("v_brain_sources").select("priority").limit(1);
if (probe.error) order = null;

let n = 0;
for (let from = 0; n < LIMIT; from += PAGE) {
  let q = sb.from("v_brain_sources").select("*");
  if (order) q = q.order(order, { ascending: true });
  q = q.order("date", { ascending: false, nullsFirst: false }).order("source_id", { ascending: true }).range(from, from + PAGE - 1);
  const { data, error } = await q;
  if (error) throw error;
  if (!data.length) break;
  const todo = data.map(norm).filter((s) => !done.has(s.source_id) && s.content.trim()).slice(0, LIMIT - n);
  for (let i = 0; i < todo.length; i += BATCH) {
    const b = todo.slice(i, i + BATCH);
    const vecs = await embed(b.map((s) => [s.title, s.content].filter(Boolean).join("\n")));
    const { error: e2 } = await sb.from("brain_chunks").upsert(b.map((s, k) => ({ ...s, embedding: JSON.stringify(vecs[k]) })), { onConflict: "source_id" });
    if (e2) throw e2;
    b.forEach((s) => done.add(s.source_id));
    n += b.length;
  }
  if (todo.length) console.log(`+${todo.length} (session ${n}) · ${await coverage()}`);
  if (data.length < PAGE) break;
}
console.log(`terminé : ${n} nouveaux · ${await coverage()}`);

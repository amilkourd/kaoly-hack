#!/usr/bin/env node
/**
 * Indexation du Cerveau : v_brain_sources → embeddings (AI Gateway) → brain_chunks.
 *   node packages/ml/brain/index.mjs [--limit N] [--concurrency 4]
 * Clés lues dans .env.local, jamais affichées. Reprend là où il s'est arrêté (ignore les chunks déjà indexés).
 * Ordre : 1) équipements et clients des interventions planifiées du 2 déc. 2026 et tout leur historique (Paris + Lyon),
 *         2) le reste, du plus récent au plus ancien. Affiche la couverture réelle (v_brain_coverage).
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
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? Number(process.argv[i + 1]) : d; };
const LIMIT = arg("--limit", Infinity), CONC = arg("--concurrency", 4);
const SITE = (() => { const i = process.argv.indexOf("--site"); return i > 0 ? process.argv[i + 1] : null; })();
const SKIP_DEMO = process.argv.includes("--skip-demo");
const PAGE = 1000, BATCH = 250;
const COLS = "source_type, source_id, chunk_index, site, client_id, equipement_id, intervention_id, date_source, titre, texte_anonymise, metadata";
const key = (r) => `${r.source_type}:${r.source_id}:${r.chunk_index}`;

async function embed(texts) {
  for (let attempt = 0; ; attempt++) {
    let status = 0;
    try {
      const r = await fetch(GW, { method: "POST", headers: { Authorization: `Bearer ${KEY}`, "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, input: texts.map((t) => t.slice(0, 8000)) }) });
      status = r.status;
      if (r.ok) return (await r.json()).data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
    } catch { status = -1; }
    if (attempt >= 6) throw new Error(`embeddings HTTP ${status}`);
    console.log(`  passerelle HTTP ${status}, nouvel essai ${attempt + 1}`);
    await new Promise((s) => setTimeout(s, 1000 * 2 ** attempt)); // attente réelle avant nouvel essai (débit)
  }
}

async function coverage() {
  const { data, error } = await sb.from("v_brain_coverage").select("*");
  if (error || !data) return "couverture indisponible";
  let i = 0, t = 0; const per = [];
  for (const r of data) { i += Number(r.indexes ?? 0); t += Number(r.a_indexer ?? 0); per.push(`${r.source_type}/${r.site} ${r.indexes}/${r.a_indexer}`); }
  return `${i} of ${t} texts indexed (${per.join(", ")})`;
}

const done = new Set();
for (let from = 0; ; from += PAGE) {
  const { data, error } = await sb.from("brain_chunks").select("source_type, source_id, chunk_index").not("embedding", "is", null).order("id").range(from, from + PAGE - 1);
  if (error) throw error;
  data.forEach((d) => done.add(key(d)));
  if (data.length < PAGE) break;
}
console.log(`déjà indexés : ${done.size} · ${await coverage()}`);

let n = 0;
async function indexRows(rows) {
  const todo = [];
  for (const r of rows) {
    if (todo.length >= LIMIT - n) break;
    if (done.has(key(r)) || !r.texte_anonymise?.trim()) continue;
    done.add(key(r)); // dédoublonne aussi à l'intérieur du lot
    todo.push(r);
  }
  const batches = [];
  for (let i = 0; i < todo.length; i += BATCH) batches.push(todo.slice(i, i + BATCH));
  for (let i = 0; i < batches.length; i += CONC) {
    await Promise.all(batches.slice(i, i + CONC).map(async (b) => {
      const vecs = await embed(b.map((s) => [s.titre, s.texte_anonymise].filter(Boolean).join("\n")));
      const rows = b.map((s, k) => ({ ...s, embedding: JSON.stringify(vecs[k]) }));
      for (let j = 0; j < rows.length; j += 50) {
        for (let attempt = 0; ; attempt++) {
          const { error } = await sb.from("brain_chunks").upsert(rows.slice(j, j + 50), { onConflict: "source_type,source_id,chunk_index" });
          if (!error) break;
          if (error.code === "53100" || /No space left/i.test(error.message)) {
            console.log(`ARRÊT : base pleine (${error.code}). Aucun nouvel essai. ${await coverage()}`);
            process.exit(2);
          }
          if (attempt >= 5) throw error;
          console.log(`  écriture : ${error.message.slice(0, 80)}, nouvel essai ${attempt + 1}`);
          await new Promise((s) => setTimeout(s, 1500 * (attempt + 1)));
        }
      }
      n += b.length;
    }));
  }
  return todo.length;
}

// 1) Jour de démo : équipements et clients des interventions planifiées du 2 déc. 2026
if (!SKIP_DEMO) {
const { data: demo, error: e0 } = await sb.from("interventions").select("equipement_id, client_id").eq("date_prevue", "2026-12-02").eq("est_test", false);
if (e0) throw e0;
const eqs = [...new Set(demo.map((d) => d.equipement_id).filter(Boolean))];
const cls = [...new Set(demo.map((d) => d.client_id).filter(Boolean))];
let demoRows = [];
for (const [col, ids] of [["equipement_id", eqs], ["client_id", cls]]) {
  for (let i = 0; i < ids.length; i += 50) {
    const { data, error } = await sb.from("v_brain_sources").select(COLS).in(col, ids.slice(i, i + 50)).limit(5000);
    if (error) throw error;
    demoRows.push(...data);
  }
}
// + rapports, médias, appels, décisions (types non historiques) : petits volumes, tout de suite
{
  const { data, error } = await sb.from("v_brain_sources").select(COLS).neq("source_type", "intervention").limit(5000);
  if (!error) demoRows.push(...data);
}
const k1 = await indexRows(demoRows);
console.log(`jour de démo (${demo.length} interventions, ${eqs.length} équipements, ${cls.length} clients) : +${k1} · ${await coverage()}`);
}

// 2) Le reste, du plus récent au plus ancien, par fenêtres d'un mois (un tri global sur la vue dépasse le délai SQL)
async function q(fn) {
  for (let attempt = 0; ; attempt++) {
    const { data, error } = await fn();
    if (!error) return data;
    if (attempt >= 4) throw error;
    console.log(`  SQL ${error.code ?? ""} ${error.message}, nouvel essai`);
    await new Promise((s) => setTimeout(s, 2000 * (attempt + 1)));
  }
}
const months = [];
for (let d = new Date(Date.UTC(2027, 0, 1)); d > new Date(Date.UTC(2019, 0, 1)); d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1))) months.push(d);
for (let m = 0; m + 1 < months.length && n < LIMIT; m++) {
  const hi = months[m].toISOString(), lo = months[m + 1].toISOString();
  let k = 0, seen = 0;
  for (let from = 0; ; from += PAGE) {
    const data = await q(() => { let x = sb.from("v_brain_sources").select(COLS).gte("date_source", lo).lt("date_source", hi); if (SITE) x = x.eq("site", SITE); return x
      .order("source_type").order("source_id").order("chunk_index").range(from, from + PAGE - 1); });
    seen += data.length;
    k += await indexRows(data);
    if (data.length < PAGE) break;
  }
  if (seen) console.log(`${lo.slice(0, 7)} : ${seen} sources, +${k} · ${await coverage()} · ${new Date().toLocaleTimeString("fr-FR")}`);
}
// Sources sans date
{
  const data = await q(() => { let x = sb.from("v_brain_sources").select(COLS).is("date_source", null); if (SITE) x = x.eq("site", SITE); return x.limit(5000); });
  if (data.length) console.log(`sans date : ${data.length}, +${await indexRows(data)}`);
}
console.log(`terminé : ${n} nouveaux · ${await coverage()}`);

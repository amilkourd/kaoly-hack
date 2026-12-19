// Purge les lignes de test (est_test) créées par les agents de build : fichiers du bucket medias puis lignes en base.
// Usage : node supabase/seed/purge-tests.mjs            (affiche ce qui serait supprimé)
//         node supabase/seed/purge-tests.mjs --yes      (supprime)
import { createClient } from '@supabase/supabase-js';
import { loadEnv } from './db.mjs';
loadEnv();
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { data: its } = await admin.from('interventions').select('id, cree_par, symptome, created_at').eq('est_test', true);
const ids = (its ?? []).map((i) => i.id);
const { data: med } = ids.length ? await admin.from('medias').select('storage_bucket, storage_path').in('intervention_id', ids) : { data: [] };
const { data: med2 } = await admin.from('medias').select('storage_bucket, storage_path').eq('est_test', true);
const files = [...new Set([...(med ?? []), ...(med2 ?? [])].filter((m) => m.storage_bucket === 'medias').map((m) => m.storage_path))];
console.log(`interventions de test : ${ids.length}`, (its ?? []).map((i) => `${i.id} (${i.cree_par})`));
console.log(`fichiers medias : ${files.length}`);
if (!process.argv.includes('--yes')) { console.log('Rien supprimé. Relancer avec --yes pour purger.'); process.exit(0); }
if (files.length) { const r = await admin.storage.from('medias').remove(files); if (r.error) throw r.error; }
const { data, error } = await admin.rpc('purge_tests');
if (error) throw error;
console.table(data);

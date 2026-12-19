// Test de fumée des RPC du parcours phare, avec la clé ANON (comme l'app / l'agent vocal), puis nettoyage (service_role).
// Usage : node supabase/seed/smoke-rpc.mjs
import { createClient } from '@supabase/supabase-js';
import { loadEnv } from './db.mjs';
loadEnv();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const must = (r, label) => { if (r.error) { console.error('ÉCHEC', label, r.error); process.exit(1); } console.log('ok', label); return r.data; };

const found = must(await anon.rpc('find_client', { p_query: 'Pausa Café Lyon 5e', p_agent: 'smoke_test' }), 'find_client (nom)');
console.log('  →', found.slice(0, 2).map((c) => `${c.id} ${c.raison_sociale} (${c.site}, score ${c.score.toFixed(2)})`));
const byTel = must(await anon.rpc('find_client', { p_telephone: '+33 1 99 00 56 75', p_agent: 'smoke_test' }), 'find_client (téléphone)');
console.log('  →', byTel.map((c) => `${c.id} ${c.raison_sociale}`));
const client = found[0];
const eq = must(await anon.from('equipements').select('id,type').eq('client_id', client.id).ilike('type', '%froide%').limit(1), 'lecture équipements');
const it = must(await anon.rpc('create_intervention', {
  p_client_id: client.id, p_symptome: 'SMOKE TEST — la chambre froide ne descend plus en dessous de 8 °C',
  p_equipement_id: eq[0]?.id ?? null, p_priorite: 'P1', p_panne_predite: 'FROID-01', p_confiance: 0.7, p_cree_par: 'smoke_test',
}), 'create_intervention');
console.log('  →', it.id, it.site, it.statut, it.equipement_id);
const slots = must(await anon.rpc('propose_slot', { p_intervention_id: it.id, p_agent: 'smoke_test' }), 'propose_slot');
console.table(slots);
must(await anon.rpc('assign_tech', { p_intervention_id: it.id, p_technicien_id: slots[0].technicien_id, p_date: slots[0].date, p_creneau: slots[0].creneau, p_par: 'smoke_test' }), 'assign_tech');
const v = must(await anon.rpc('log_validation', { p_objet_type: 'intervention', p_objet_id: it.id, p_decision: 'valide', p_duree_sec: 3.5, p_role: 'smoke_test' }), 'log_validation');
console.log('  →', v.decision, v.site);
const ins = await anon.from('interventions').insert({ id: 'HACK', site: 'paris', source_site: 'x', statut: 'x' });
console.log(ins.error ? 'ok écriture directe anon refusée (RLS)' : 'ÉCHEC : écriture directe anon acceptée !');

// nettoyage
await admin.from('validations').delete().eq('objet_id', it.id);
await admin.from('interventions').delete().eq('id', it.id);
await admin.from('agent_actions').delete().or('agent.eq.smoke_test,objet_id.eq.' + it.id);
console.log('nettoyé');

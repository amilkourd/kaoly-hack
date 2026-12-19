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
  p_client_id: client.id, p_symptome: 'SMOKE TEST — Mme Dupont, 06 12 34 56 78 : la chambre froide ne descend plus en dessous de 8 °C',
  p_equipement_id: eq[0]?.id ?? null, p_priorite: 'P1', p_panne_predite: 'FROID-01', p_confiance: 0.7, p_cree_par: 'smoke_test',
}), 'create_intervention');
console.log('  →', it.id, it.site, it.statut, it.equipement_id);
const flag = must(await anon.from('interventions').select('est_test').eq('id', it.id).single(), 'lecture est_test');
console.log(flag.est_test ? 'ok intervention marquée est_test (cree_par contient « test »)' : 'ÉCHEC : intervention de test non marquée !');
const slots = must(await anon.rpc('propose_slot', { p_intervention_id: it.id, p_agent: 'smoke_test' }), 'propose_slot');
console.table(slots);
// Kelvin propose (sans réserver), le bureau valide en 1 clic
const prop = must(await anon.rpc('propose_and_store', { p_intervention_id: it.id, p_agent: 'smoke_test' }), 'propose_and_store');
console.log('  →', prop.technicien_id, prop.technicien_nom, prop.date, prop.creneau, `${prop.distance_km} km`, `${prop.alternatives.length} alternatives`);
const stored = must(await anon.from('interventions').select('statut, technicien_id, proposition').eq('id', it.id).single(), 'proposition lisible par la console');
console.log(stored.statut === 'a_planifier' && stored.technicien_id === null && stored.proposition?.creneau === prop.creneau
  ? 'ok proposition stockée, intervention toujours à planifier' : 'ÉCHEC : proposition mal stockée !', stored.statut);
const acc = must(await anon.rpc('accept_proposition', { p_intervention_id: it.id, p_role: 'smoke_test', p_duree_sec: 3.5 }), 'accept_proposition');
console.log('  →', acc.statut, acc.technicien_id, acc.date_prevue, acc.creneau, acc.validee_at ? 'validée' : 'NON validée');
const v = must(await anon.from('validations').select('decision, site, avant').eq('objet_id', it.id).single(), 'validation enregistrée');
console.log('  →', v.decision, v.site, v.avant?.technicien_id);
const notFound = await anon.rpc('accept_proposition', { p_intervention_id: 'INT-NOPE' });
console.log(notFound.error?.code === 'P0002' && /^Unknown intervention/.test(notFound.error.message)
  ? 'ok erreur en anglais avec code (P0002)' : 'ÉCHEC message/code : ' + JSON.stringify(notFound.error));

// terrain : upload vidéo (clé anon) → add_media → write_report → dataset anonymisé
const videoPath = `interventions/${it.id}/${Date.now()}.mp4`;
const up = await anon.storage.from('medias').upload(videoPath, new Blob([new Uint8Array(2048)], { type: 'video/mp4' }), { contentType: 'video/mp4', upsert: false });
must(up, 'upload vidéo anon (bucket medias)');
const badPath = await anon.storage.from('medias').upload(`ailleurs/${Date.now()}.mp4`, new Blob([new Uint8Array(16)]), { contentType: 'video/mp4' });
console.log(badPath.error ? 'ok upload hors interventions/<id>/ refusé' : 'ÉCHEC : upload hors chemin accepté !');
const badMime = await anon.storage.from('medias').upload(`interventions/${it.id}/x.html`, new Blob(['<html>']), { contentType: 'text/html' });
console.log(badMime.error ? 'ok upload text/html refusé' : 'ÉCHEC : upload text/html accepté !');
const publicUrl = anon.storage.from('medias').getPublicUrl(videoPath).data.publicUrl;
const media = must(await anon.rpc('add_media', { p_intervention_id: it.id, p_type: 'video', p_storage_path: videoPath, p_duree_sec: 12,
  p_contexte: { heure: new Date().toISOString(), source: 'smoke_test' }, p_created_by: 'smoke_test' }), 'add_media');
console.log('  →', media.id, media.storage_path, (await fetch(publicUrl)).status === 200 ? 'URL publique OK' : 'URL publique KO');
const fakeMedia = await anon.rpc('add_media', { p_intervention_id: it.id, p_type: 'video', p_storage_path: 'interventions/inexistant.mp4' });
console.log(fakeMedia.error ? 'ok add_media sur fichier absent refusé' : 'ÉCHEC : add_media sans fichier accepté !');
const rep = must(await anon.rpc('write_report', { p_intervention_id: it.id, p_panne_constatee: 'Ventilateur évaporateur HS, appeler Jean Martin au 06 98 76 54 32',
  p_code_panne: 'FROID-01', p_resultat: 'resolu', p_texte: 'Ventilateur évaporateur remplacé (VENT-POL-101). Essais OK.',
  p_pieces: [{ ref: 'VENT-POL-101', quantite: 1 }], p_dicte: true, p_duree_min: 55 }), 'write_report');
console.log('  →', rep.id, rep.code_panne, rep.resultat);
const after = must(await anon.from('interventions').select('statut,code_panne,rapport,compte_rendu').eq('id', it.id).single(), 'intervention clôturée');
console.log('  →', after);
const ds = must(await anon.from('dataset_items').select('entree,label,texte_anonymise,features').eq('source_id', it.id), 'dataset_items');
console.log('  →', ds);
const leak = ds.some((d) => /Dupont|06 12 34|Martin|06 98/.test(JSON.stringify(d)));
console.log(leak ? 'ÉCHEC : donnée personnelle dans dataset_items !' : 'ok dataset_items anonymisé');
const badRes = await anon.rpc('write_report', { p_intervention_id: it.id, p_panne_constatee: 'x', p_resultat: 'nimporte' });
console.log(badRes.error ? 'ok resultat invalide refusé' : 'ÉCHEC : resultat invalide accepté');

const brainIns = await anon.from('brain_chunks').insert({ source_type: 'intervention', source_id: 'HACK', texte_anonymise: 'x' });
console.log(brainIns.error ? 'ok écriture anon dans brain_chunks refusée (service_role seulement)' : 'ÉCHEC : écriture anon dans brain_chunks acceptée !');
// match_brain_chunks (clé anon, PostgREST) : un chunk réel doit se retrouver lui-même en tête, sim ≈ 1, < 1 s.
const ref = must(await anon.from('brain_chunks').select('id, site, equipement_id, embedding').eq('site', 'lyon').eq('est_test', false)
  .not('equipement_id', 'is', null).not('embedding', 'is', null).limit(1).single(), 'lecture brain_chunks (anon)');
for (const [nom, args] of [['sans filtre', {}], ['filtre site', { p_site: ref.site }], ['filtre équipement', { p_equipement_id: ref.equipement_id }]]) {
  const t0 = performance.now();
  const m = must(await anon.rpc('match_brain_chunks', { p_embedding: ref.embedding, p_match_count: 5, ...args }), `match_brain_chunks (${nom})`);
  const ms = Math.round(performance.now() - t0);
  const okRes = m[0]?.id === ref.id && m[0].similarity > 0.999 && ms < 1000
    && (!args.p_site || m.every((x) => x.site === ref.site)) && (!args.p_equipement_id || m.every((x) => x.equipement_id === ref.equipement_id));
  console.log(okRes ? `ok match_brain_chunks ${nom} : ${m.length} résultats, 1er = chunk source (sim ${m[0].similarity.toFixed(4)}), ${ms} ms` : `ÉCHEC match_brain_chunks ${nom}`, okRes ? '' : { ms, premier: m[0]?.id, attendu: ref.id });
  if (!okRes) process.exit(1);
}
const ins = await anon.from('interventions').insert({ id: 'HACK', site: 'paris', source_site: 'x', statut: 'x' });
console.log(ins.error ? 'ok écriture directe anon refusée (RLS)' : 'ÉCHEC : écriture directe anon acceptée !');

const inCockpit = must(await anon.from('v_interventions_finance').select('id').eq('id', it.id), 'lecture cockpit');
console.log(inCockpit.length === 0 ? 'ok intervention de test absente des vues cockpit' : 'ÉCHEC : test visible dans le cockpit !');

if (process.argv.includes('--keep')) { console.log('--keep : lignes de test conservées (purge : node supabase/seed/purge-tests.mjs --yes)'); process.exit(0); }
// nettoyage
await admin.storage.from('medias').remove([videoPath]);
await admin.from('dataset_items').delete().eq('source_id', it.id);
await admin.from('medias').delete().eq('intervention_id', it.id);
await admin.from('rapports').delete().eq('intervention_id', it.id);
await admin.from('pieces_utilisees').delete().eq('intervention_id', it.id).eq('source', 'app');
await admin.from('factures').delete().eq('intervention_id', it.id).eq('source', 'app');
await admin.from('validations').delete().eq('objet_id', it.id);
await admin.from('interventions').delete().eq('id', it.id);
await admin.from('agent_actions').delete().or('agent.eq.smoke_test,objet_id.eq.' + it.id);
console.log('nettoyé');

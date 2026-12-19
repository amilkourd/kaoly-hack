// Contrôle du parcours phare en base, avec la clé ANON (comme Kelvin, la Console Bureau et l'app terrain),
// chaque étape relue. Les lignes créées sont en convention de test (symptôme « [TEST] », p_agent / p_role « test_parcours »)
// et supprimées à la fin PAR IDENTIFIANT (jamais de purge globale).
// Pour vérifier le cockpit et v_admin_hours (qui excluent les tests), l'intervention est démarquée le temps d'une lecture
// (mark_test, service_role), puis remarquée et supprimée — y compris en cas d'erreur (finally).
// Usage : node supabase/seed/parcours.mjs
import { createClient } from '@supabase/supabase-js';
import { loadEnv } from './db.mjs';
loadEnv();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const TAG = 'test_parcours';
let failures = 0;
const step = (n, label, ok, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${String(n).padStart(2)}. ${label}${detail ? ' — ' + detail : ''}`);
  return ok;
};
const err = (r) => (r.error ? `${r.error.code ?? ''} ${r.error.message}` : '');

let id = null;
let videoPath = null;
let devisSnapshot = null;
let factureId = null;
const planIds = [];
let nextId = null;
const planFactures = [];
const kpi = async () => (await anon.from('v_admin_hours').select('indicateur, nombre, heures').eq('section', 'realised_since_go_live')).data ?? [];
const pick = (rows, k) => rows.find((r) => r.indicateur === k) ?? {};

try {
  // 1. find_client (le client dit son nom / son téléphone)
  let r = await anon.rpc('find_client', { p_query: 'Pausa Café Lyon 5e', p_agent: TAG });
  const client = r.data?.[0];
  if (!step(1, 'find_client', !r.error && client?.id === '411LY0100', r.error ? err(r) : `${client?.id} ${client?.raison_sociale} (score ${client?.score?.toFixed(2)})`)) throw new Error('stop');

  const before = await kpi();

  // 2. create_intervention par Kelvin, avec la panne prédite
  const eq = (await anon.from('equipements').select('id,type').eq('client_id', client.id).ilike('type', '%froide%').limit(1)).data?.[0];
  r = await anon.rpc('create_intervention', {
    p_client_id: client.id, p_equipement_id: eq?.id ?? null, p_priorite: 'P1', p_canal: 'voix', p_cree_par: 'Kelvin',
    p_symptome: '[TEST] Bonjour, ici Mme Dupont, 06 12 34 56 78 : ma chambre froide ne descend plus en dessous de 8 °C',
    p_panne_predite: 'FROID-01', p_confiance: 0.72,
  });
  id = r.data?.id ?? null;
  const it = id ? (await anon.from('interventions').select('statut, site, panne_predite, confiance, cree_par, est_test').eq('id', id).single()).data : null;
  if (!step(2, 'create_intervention', !r.error && it?.statut === 'a_planifier' && it?.panne_predite === 'FROID-01' && it?.est_test === true,
    r.error ? err(r) : `${id} ${it?.site} ${it?.statut} panne_predite=${it?.panne_predite} confiance=${it?.confiance} cree_par=${it?.cree_par} est_test=${it?.est_test}`)) throw new Error('stop');

  // 3. propose_and_store (Kelvin propose, ne réserve pas)
  r = await anon.rpc('propose_and_store', { p_intervention_id: id, p_agent: 'Kelvin' });
  const prop = r.data;
  const st = (await anon.from('interventions').select('statut, technicien_id, proposition').eq('id', id).single()).data;
  step(3, 'propose_and_store', !r.error && st?.statut === 'a_planifier' && !st?.technicien_id && st?.proposition?.creneau === prop?.creneau,
    r.error ? err(r) : `${prop?.technicien_id} ${prop?.technicien_nom}, ${prop?.date} ${prop?.creneau}, ${prop?.distance_km} km, ${prop?.alternatives?.length} alternatives ; intervention toujours ${st?.statut}`);

  // 4. accept_proposition (Console Bureau, 1 clic)
  r = await anon.rpc('accept_proposition', { p_intervention_id: id, p_role: TAG, p_duree_sec: 4.5 });
  step(4, 'accept_proposition', !r.error && r.data?.statut === 'planifiee' && r.data?.technicien_id === prop?.technicien_id && !!r.data?.validee_at,
    r.error ? err(r) : `${r.data?.statut} ${r.data?.technicien_id} ${r.data?.date_prevue} ${r.data?.creneau} validée`);

  // 5. validations
  r = await anon.from('validations').select('decision, duree_sec, site, avant, apres, est_test').eq('objet_id', id);
  const v = r.data?.[0];
  step(5, 'validations', !r.error && r.data?.length === 1 && v?.decision === 'valide' && v?.avant?.technicien_id === prop?.technicien_id,
    r.error ? err(r) : `${v?.decision}, ${v?.duree_sec} s, site ${v?.site}, avant=${v?.avant?.technicien_id} après=${v?.apres?.technicien_id}`);

  // 6. upload vidéo (anon) + add_media
  videoPath = `interventions/${id}/${Date.now()}.mp4`;
  const up = await anon.storage.from('medias').upload(videoPath, new Blob([new Uint8Array(4096)], { type: 'video/mp4' }), { contentType: 'video/mp4', upsert: false });
  r = up.error ? up : await anon.rpc('add_media', { p_intervention_id: id, p_type: 'video', p_storage_path: videoPath, p_duree_sec: 14,
    p_contexte: { heure: new Date().toISOString(), equipement_id: eq?.id ?? null }, p_created_by: TAG });
  const pub = anon.storage.from('medias').getPublicUrl(videoPath).data.publicUrl;
  const httpOk = !r.error && (await fetch(pub)).status === 200;
  step(6, 'upload + add_media', !r.error && httpOk, r.error ? err(r) : `${videoPath}, URL publique ${httpOk ? 'OK' : 'KO'}`);

  // 7. write_report avec la vraie panne (pièce réelle du catalogue)
  const PIECE = (await anon.from('pieces').select('ref').ilike('ref', 'SOND%').limit(1)).data?.[0]?.ref ?? (await anon.from('pieces').select('ref').limit(1)).data?.[0]?.ref;
  r = await anon.rpc('write_report', { p_intervention_id: id, p_code_panne: 'FROID-03', p_resultat: 'resolu', p_dicte: true, p_duree_min: 50,
    p_panne_constatee: 'Évaporateur pris en glace, sonde de dégivrage HS. Client M. Martin prévenu au 06 98 76 54 32',
    p_texte: 'Sonde de dégivrage remplacée, dégivrage complet, essais OK.', p_pieces: [{ ref: PIECE, quantite: 1 }] });
  const done = (await anon.from('interventions').select('statut, code_panne, rapport, resultat').eq('id', id).single()).data;
  step(7, 'write_report', !r.error && done?.statut === 'terminee' && done?.code_panne === 'FROID-03' && done?.rapport === 'app',
    r.error ? err(r) : `${done?.statut}, vraie panne ${done?.code_panne} (prédite FROID-01), rapport ${done?.rapport}`);
  const pu = (await anon.from('pieces_utilisees').select('ref_piece, quantite, source').eq('intervention_id', id)).data ?? [];
  step('7b', 'pièces posées enregistrées', pu.length === 1 && pu[0].ref_piece === PIECE && pu[0].source === 'app', `${pu.map((p) => `${p.ref_piece} × ${p.quantite} (${p.source})`).join(', ') || 'aucune'}`);
  // 7c. facture brouillon créée par write_report (grille 2026 du cas), détaillée
  const rapport = (await anon.from('rapports').select('facture_id').eq('intervention_id', id).single()).data;
  const fb = rapport?.facture_id ? (await anon.from('factures').select('id, statut, montant_ht, tva, montant_ttc, lignes, methode').eq('id', rapport.facture_id).single()).data : null;
  factureId = fb?.id ?? null;
  step('7c', 'facture brouillon', fb?.statut === 'brouillon' && fb?.montant_ht > 0 && Array.isArray(fb?.lignes),
    fb ? `${fb.id} ${fb.montant_ht} € HT / ${fb.montant_ttc} € TTC : ${fb.lignes.map((l) => `${l.label} ${l.montant_ht} €`).join(' + ')} — ${fb.methode}` : 'aucune facture');

  // 8. dataset_items anonymisé
  r = await anon.from('dataset_items').select('entree, label, texte_anonymise, features, est_test').eq('source_id', id);
  const d = r.data?.[0];
  const leak = /Dupont|Martin|06 12 34|06 98 76/.test(JSON.stringify(r.data ?? []));
  step(8, 'dataset_items anonymisé', !r.error && r.data?.length === 1 && d?.label === 'FROID-03' && !leak && d?.features?.panne_predite === 'FROID-01',
    r.error ? err(r) : `label ${d?.label}, entrée « ${d?.entree} »${leak ? ' — DONNÉE PERSONNELLE !' : ''}`);

  // 9. cockpit : invisible tant que est_test, visible une fois démarqué (live, sans refresh_cockpit)
  const hidden = (await anon.from('v_interventions_finance').select('id').eq('id', id)).data ?? [];
  await admin.rpc('mark_test', { p_intervention_id: id, p_est_test: false });
  r = await anon.from('v_interventions_finance').select('id, statut_facturation, heures_terrain, cout_mo, cout_pieces, ca_ht, marge_directe, panne_predite, code_panne').eq('id', id);
  const f = r.data?.[0];
  step(9, 'cockpit (v_interventions_finance)', hidden.length === 0 && !r.error && !!f,
    r.error ? err(r) : `masquée en test : ${hidden.length === 0 ? 'oui' : 'NON'} ; démarquée : ${f ? `visible, ${f.heures_terrain} h, coût MO ${f.cout_mo} €, pièces ${f.cout_pieces} €, CA ${f.ca_ht} € (pas encore facturée), marge ${f.marge_directe} €` : 'INVISIBLE'} (vue en direct, refresh_cockpit inutile)`);

  // 9b. brouillon visible à part, CA de l'intervention encore à 0 ; 9c. le bureau valide → émise, le CA bouge
  const draft = (await anon.from('v_factures_brouillon').select('id, montant_ht, libelle_statut').eq('id', factureId)).data?.[0];
  step('9b', 'brouillon à part dans le cockpit', !!draft && Number(f?.ca_ht) === 0,
    draft ? `${draft.id} « ${draft.libelle_statut} » ${draft.montant_ht} € HT ; CA de l'intervention ${f?.ca_ht} €` : 'absent de v_factures_brouillon');
  r = await anon.rpc('log_validation', { p_objet_type: 'facture', p_objet_id: factureId, p_decision: 'valide', p_duree_sec: 5, p_role: TAG });
  const em = (await anon.from('factures').select('statut, date_facture, date_echeance, montant_ht').eq('id', factureId).single()).data;
  const f2 = (await anon.from('v_interventions_finance').select('ca_ht, marge_directe').eq('id', id).single()).data;
  step('9c', 'facture validée → émise, CA de l’intervention', !r.error && em?.statut === 'emise' && Number(f2?.ca_ht) === Number(em?.montant_ht),
    r.error ? err(r) : `${em?.statut} le ${em?.date_facture}, échéance ${em?.date_echeance} ; CA ${f2?.ca_ht} €, marge ${f2?.marge_directe} €`);

  // 9d. Cerveau : l'intervention, son rapport, la vidéo et la décision sont dans v_brain_sources (anonymisés)
  const bs = (await anon.from('v_brain_sources').select('source_type, source_id, titre, texte_anonymise, metadata').eq('intervention_id', id)).data ?? [];
  const types = [...new Set(bs.map((b) => b.source_type))].sort();
  const bsLeak = /Dupont|Martin|06 12 34|06 98 76/.test(JSON.stringify(bs));
  step('9d', 'Cerveau : v_brain_sources', ['decision', 'field_media', 'intervention', 'report'].every((t) => types.includes(t)) && !bsLeak,
    `${bs.length} textes (${types.join(', ')})${bsLeak ? ' — DONNÉE PERSONNELLE !' : ', anonymisés'} ; vidéo : ${bs.find((b) => b.source_type === 'field_media')?.metadata?.media_url ? 'URL présente' : 'pas d’URL'}`);
  // 9e. context_for sur une intervention suivante sur la même machine → renvoie celle-ci, avec la vidéo
  r = await anon.rpc('create_intervention', { p_client_id: client.id, p_equipement_id: eq?.id ?? null, p_symptome: '[TEST] nouvelle panne sur la même machine', p_cree_par: TAG });
  nextId = r.data?.id ?? null;
  const ctx = nextId ? await anon.rpc('context_for', { p_intervention_id: nextId }) : r;
  const li = ctx.data?.last_intervention;
  step('9e', 'context_for (intervention suivante, même machine)', !ctx.error && li?.id === id && li?.medias?.length === 1,
    ctx.error ? err(ctx) : `dernière intervention ${li?.id} du ${li?.date}, ${li?.code_panne} (${li?.resultat}), technicien ${li?.technicien_nom}, ${li?.medias?.length} média(s) ; ${ctx.data?.nb_interventions_passees} interventions passées, dernière panne ${ctx.data?.derniere_panne?.code_panne}`);

  // 10. v_admin_hours bouge (section realised_since_go_live)
  const after = await kpi();
  const k0 = Number(pick(before, 'kelvin_intake_calls').nombre ?? 0), k1 = Number(pick(after, 'kelvin_intake_calls').nombre ?? 0);
  const v0 = Number(pick(before, 'office_validation_time').nombre ?? 0), v1 = Number(pick(after, 'office_validation_time').nombre ?? 0);
  const r0 = Number(pick(before, 'reports_written_in_app').nombre ?? 0), r1 = Number(pick(after, 'reports_written_in_app').nombre ?? 0);
  step(10, 'v_admin_hours (realised_since_go_live)', k1 === k0 + 1 && v1 === v0 + 1 && r1 === r0 + 1,
    `appels Kelvin ${k0}→${k1} (${pick(after, 'kelvin_intake_calls').heures} h), validations ${v0}→${v1}, rapports ${r0}→${r1}, net ${pick(after, 'net_hours_freed').heures} h`);
  const kc = (await anon.from('v_kpi_ceo').select('interventions_creees_par_agents, validations_bureau').single()).data;
  step(11, 'v_kpi_ceo', !!kc && kc.interventions_creees_par_agents >= 1, `interventions créées par agents ${kc?.interventions_creees_par_agents}, validations ${kc?.validations_bureau}`);
  // 12. devis : le bureau valide un devis rédigé (« a_envoyer ») → envoyé ; ligne restaurée ensuite
  const dv = (await anon.from('devis').select('*').eq('statut', 'a_envoyer').order('id').limit(1)).data?.[0];
  if (dv) {
    devisSnapshot = dv;
    r = await anon.rpc('log_validation', { p_objet_type: 'devis', p_objet_id: dv.id, p_decision: 'valide', p_duree_sec: 6, p_role: TAG,
      p_avant: { montant_ht: dv.montant_ht, statut: dv.statut } });
    const dv2 = (await anon.from('devis').select('statut, date_envoi, valide_par').eq('id', dv.id).single()).data;
    step(12, 'devis validé (log_validation)', !r.error && dv2?.statut === 'en_attente' && !!dv2?.date_envoi,
      r.error ? err(r) : `${dv.id} ${dv.objet} ${dv.montant_ht} € : ${dv.statut} → ${dv2?.statut}, envoyé le ${dv2?.date_envoi}`);
  } else step(12, 'devis validé (log_validation)', false, 'aucun devis a_envoyer');
  // 13. lignes du planning (PLAN-2026-*) : revisite → symptôme de l'intervention d'origine ; dépannage sans symptôme → contexte seul.
  //     Copies de TEST (id PLAN-2026-T…, est_test, sans technicien ni créneau), jamais les vraies lignes du planning.
  const models = {
    revisite: (await admin.from('interventions').select('*').eq('source_file', 'interventions_planifiees.csv').eq('type', 'revisite').eq('date_prevue', '2026-12-02').not('intervention_origine', 'is', null).order('id').limit(1)).data?.[0],
    depannage: (await admin.from('interventions').select('*').eq('source_file', 'interventions_planifiees.csv').eq('type', 'depannage').eq('date_prevue', '2026-12-02').not('equipement_id', 'is', null).order('id').limit(1)).data?.[0],
  };
  for (const [kind, m] of Object.entries(models)) {
    const n = kind === 'revisite' ? 13 : 14;
    if (!m) { step(n, `planning ${kind}`, false, 'aucune ligne modèle'); continue; }
    const pid = `PLAN-2026-T${Date.now().toString().slice(-6)}-${kind === 'revisite' ? 'R' : 'D'}`;
    planIds.push(pid);
    const { id: _i, created_at: _c, updated_at: _u, ...rest } = m;
    const ins = await admin.from('interventions').insert({ ...rest, id: pid, source_id: pid, source_site: 'app', source_file: TAG, cree_par: TAG,
      est_test: true, technicien_id: null, creneau: null, proposition: null });
    if (ins.error) { step(n, `planning ${kind}`, false, err(ins)); continue; }
    r = await anon.rpc('write_report', { p_intervention_id: pid, p_panne_constatee: 'Constat test', p_code_panne: 'FROID-02', p_resultat: 'resolu', p_duree_min: 40 });
    const di = (await anon.from('dataset_items').select('entree, label, features').eq('source_id', pid)).data?.[0];
    const ok = !r.error && !!di && (kind === 'revisite'
      ? di.features?.symptome_source === 'intervention_origine' && !!di.entree && di.features?.intervention_origine === m.intervention_origine
      : di.entree === null && di.features?.symptome_disponible === false && !!di.features?.equipement_type);
    step(n, `planning ${kind} (${m.id} copié en ${pid})`, ok, r.error ? err(r) : kind === 'revisite'
      ? `entrée « ${di?.entree} » reprise de ${di?.features?.intervention_origine} (code d'origine ${di?.features?.code_panne_origine ?? '—'})`
      : `pas de symptôme dans les données : entree=${di?.entree}, contexte ${di?.features?.equipement_type}, ${di?.features?.equipement_age_ans} ans, ${di?.features?.historique_interventions} interventions passées, ${di?.features?.saison}`);
    // décision du bureau (rôle neutre « bureau ») sur la facture d'un objet de test → la décision hérite de est_test
    const fid = (await anon.from('rapports').select('facture_id').eq('intervention_id', pid).single()).data?.facture_id;
    if (fid) {
      planFactures.push(fid);
      const lv = await anon.rpc('log_validation', { p_objet_type: 'facture', p_objet_id: fid, p_decision: 'valide', p_duree_sec: 3, p_role: 'bureau' });
      const vt = (await anon.from('validations').select('est_test').eq('objet_id', fid)).data?.[0];
      step(`${n}b`, `décision sur facture de test (${fid}, rôle bureau)`, !lv.error && vt?.est_test === true, lv.error ? err(lv) : `validations.est_test = ${vt?.est_test}`);
    }
  }
} catch (e) {
  if (e.message !== 'stop') step('!', 'exception', false, e.message);
} finally {
  // nettoyage par identifiant
  if (id) {
    await admin.rpc('mark_test', { p_intervention_id: id, p_est_test: true });
    if (videoPath) await admin.storage.from('medias').remove([videoPath]);
    await admin.from('rapports').update({ facture_id: null }).eq('intervention_id', id);
    await admin.from('factures').delete().eq('intervention_id', id).eq('source', 'app');
    await admin.from('dataset_items').delete().eq('source_id', id);
    await admin.from('medias').delete().eq('intervention_id', id);
    await admin.from('rapports').delete().eq('intervention_id', id);
    await admin.from('pieces_utilisees').delete().eq('intervention_id', id).eq('source', 'app');
    await admin.from('validations').delete().eq('objet_id', id);
    await admin.from('agent_actions').delete().eq('objet_id', id);
    if (factureId) { await admin.from('validations').delete().eq('objet_id', factureId); await admin.from('agent_actions').delete().eq('objet_id', factureId); }
    await admin.from('interventions').delete().eq('id', id);
  }
  if (nextId) {
    await admin.from('agent_actions').delete().eq('objet_id', nextId);
    await admin.from('interventions').delete().eq('id', nextId).eq('source_site', 'app');
  }
  for (const fid of planFactures) { await admin.from('validations').delete().eq('objet_id', fid); await admin.from('agent_actions').delete().eq('objet_id', fid); }
  for (const pid of planIds) {
    await admin.from('rapports').update({ facture_id: null }).eq('intervention_id', pid);
    await admin.from('factures').delete().eq('intervention_id', pid).eq('source', 'app');
    for (const [t, c] of [['dataset_items', 'source_id'], ['pieces_utilisees', 'intervention_id'], ['rapports', 'intervention_id'], ['agent_actions', 'objet_id']]) await admin.from(t).delete().eq(c, pid);
    await admin.from('interventions').delete().eq('id', pid).eq('source_site', 'app');
  }
  if (devisSnapshot) {
    const { id: did, statut, date_envoi, montant_ht, valide_at, valide_par } = devisSnapshot;
    await admin.from('devis').update({ statut, date_envoi, montant_ht, valide_at, valide_par }).eq('id', did);
    await admin.from('validations').delete().eq('objet_id', did).eq('role', TAG);
    await admin.from('agent_actions').delete().eq('objet_id', did).eq('agent', TAG);
  }
  await admin.from('agent_actions').delete().eq('agent', TAG);
  const left = id ? (await admin.from('interventions').select('id').eq('id', id)).data?.length : 0;
  const keep = (await admin.from('interventions').select('id').eq('id', 'INT-PAR-261219-0010')).data?.length;
  const dvBack = devisSnapshot ? (await admin.from('devis').select('statut').eq('id', devisSnapshot.id).single()).data?.statut : null;
  const planLeft = planIds.length ? (await admin.from('interventions').select('id').in('id', planIds)).data?.length : 0;
  console.log(`nettoyage PLAN de test : ${planIds.join(', ') || '—'} ${planLeft ? 'NON supprimées !' : 'supprimées'}`);
  console.log(`nettoyage : ${id ?? '—'} ${left ? 'NON supprimée !' : 'supprimée'} ; INT-PAR-261219-0010 ${keep ? 'intacte' : 'absente'}${devisSnapshot ? ` ; devis ${devisSnapshot.id} restauré (${dvBack})` : ''}`);
  console.log(failures ? `${failures} étape(s) en échec` : 'parcours complet OK');
  process.exit(failures ? 1 : 0);
}

// Test de fumée des outils de l'agent vocal contre la vraie base (sans LiveKit), puis nettoyage.
// Usage : node src/smoke-tools.ts   (lit ../../.env.local)
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
dotenv.config({ path: fileURLToPath(new URL('../../../.env.local', import.meta.url)), quiet: true });
const be = await import('./backend.ts');

const t0 = Date.now();
const lap = (l: string) => console.log(`ok ${l} (${Date.now() - t0} ms)`);
const appelId = await be.openAppel('voix', null, { source: 'smoke_test' });
lap(`openAppel → ${appelId}`);
const found = await be.findClient({ query: 'Pausa Café Lyon' });
lap(`find_client → ${found.map((c) => `${c.id} ${c.raison_sociale} ${c.ville} ${c.score.toFixed(2)}`).join(' | ')}`);
const client = found[0]!;
const eqs = await be.listEquipements(client.id);
lap(`list_equipements → ${eqs.length} (${eqs.slice(0, 3).map((e: any) => e.type).join(', ')})`);
const d = await be.predict('la chambre froide ne descend plus en dessous de 8 degrés');
lap(`predict → ${JSON.stringify(d)}`);
const it = await be.createIntervention({
  clientId: client.id, symptome: 'SMOKE TEST agent vocal — chambre froide à 8 °C', priorite: 'P1',
  pannePredite: d.code, confiance: d.confiance, appelId, canal: 'voix',
});
lap(`create_intervention → ${it.id} ${it.site} ${it.statut}`);
const slots = await be.proposeSlot(it.id);
lap(`propose_slot → ${slots.map((s) => `${s.technicien_nom} ${s.date} ${s.creneau}`).join(' | ')}`);
const a = await be.assignTech(it.id, slots[0]!.technicien_id, slots[0]!.date, slots[0]!.creneau);
lap(`assign_tech → ${a.statut} ${a.date_prevue} ${a.creneau}`);
await be.updateAppel(appelId, { transcript: 'Client : test\nAgent : test', ended_at: new Date().toISOString() });
const db = be.adminDb()!;
const ap = await db.from('appels').select('id,intervention_id,transcript').eq('id', appelId!).single();
lap(`appels lié → intervention_id=${ap.data?.intervention_id}`);

if (!process.argv.includes('--keep')) {
  await db.from('appels').update({ intervention_id: null }).eq('id', appelId!);
  await db.from('interventions').delete().eq('id', it.id);
  await db.from('appels').delete().eq('id', appelId!);
  await db.from('agent_actions').delete().eq('objet_id', it.id);
  console.log('nettoyé');
}

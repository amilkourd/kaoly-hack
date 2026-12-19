// Test de bout en bout SANS micro : rejoint une room via la route /call/token déployée, parle à l'agent
// déployé sur LiveKit Cloud en texte (topic lk.chat, remplace seulement le STT), lit ses réponses, puis vérifie la base.
// Usage : node src/e2e-chat.ts <URL du site>
import { Room, RoomEvent } from '@livekit/rtc-node';
process.on('uncaughtException', (e) => console.error('exception', e.message));
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
dotenv.config({ path: fileURLToPath(new URL('../../../.env.local', import.meta.url)), quiet: true });
const be = await import('./backend.ts');

const site = process.argv[2] ?? 'https://kaoly-hack.vercel.app';
// Room « test-… » : l'agent écrit 'Kelvin test' (lignes marquées est_test, exclues du cockpit, purgeables).
// Jeton signé localement (mêmes clés que la route /call/token, qui elle crée des rooms « appel-… »).
const { AccessToken } = await import('livekit-server-sdk');
const id = Math.random().toString(36).slice(2, 10);
const at = new AccessToken(process.env.LIVEKIT_API_KEY!, process.env.LIVEKIT_API_SECRET!, { identity: `testeur-${id}`, ttl: '15m' });
at.addGrant({ room: `test-${id}`, roomJoin: true, canPublish: true, canSubscribe: true, canPublishData: true });
const tok = { serverUrl: process.env.LIVEKIT_URL!, roomName: `test-${id}`, identity: `testeur-${id}`, participantToken: await at.toJwt() };
void site;
const room = new Room();
const t0 = Date.now();
const log = (s: string) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${s}`);
let lastAgent = Date.now();
room.registerTextStreamHandler('lk.transcription', async (reader, info) => {
  if (info.identity === tok.identity) return;
  const text = await reader.readAll().catch(() => '(coupé)');
  lastAgent = Date.now();
  log(`AGENT : ${text}`);
});
let agentState = 'initializing';
let stateAt = Date.now();
room.on(RoomEvent.ParticipantAttributesChanged, (changed, p) => {
  if (changed['lk.agent.state']) { agentState = changed['lk.agent.state']; stateAt = Date.now(); }
  const other = Object.keys(changed).filter((k) => k.startsWith('brevane.'));
  if (other.length) log(`ACTION ${other.map((k) => `${k}=${changed[k]}`).join(' ')}`);
});
await room.connect(tok.serverUrl, tok.participantToken);
log(`connecté ${tok.roomName}`);
const waitQuiet = async (max = 60000) => {
  const s = Date.now();
  await new Promise((r) => setTimeout(r, 1200));
  while (!(agentState === 'listening' && Date.now() - stateAt > 2500) && Date.now() - s < max) await new Promise((r) => setTimeout(r, 300));
};
await waitQuiet();
const say = async (t: string) => {
  log(`CLIENT : ${t}`);
  await room.localParticipant!.sendText(t, { topic: 'lk.chat' });
  await waitQuiet();
};
const script = process.argv.slice(3).length ? process.argv.slice(3) : [
  'Bonjour, ici le Pausa Café à Lyon 5e.',
  'Notre vitrine réfrigérée ne descend plus en dessous de 8 degrés depuis ce matin, on a de la marchandise dedans.',
  'Oui c’est bien cette adresse.',
  'Le ventilateur tourne, pas de givre visible.',
  'Le premier créneau me va très bien.',
  'Oui je confirme, merci.',
];
for (const line of script) await say(line);
await room.disconnect().catch(() => {});
await new Promise((r) => setTimeout(r, 4000));
const db = be.adminDb()!;
const { data } = await db.from('appels').select('id,canal,intervention_id,client_id,duree_sec,transcript').eq('meta->>room', tok.roomName);
console.log('appels:', JSON.stringify(data, null, 1));
const iid = data?.[0]?.intervention_id;
if (iid) {
  const it = await db.from('interventions').select('id,site,statut,priorite,panne_predite,confiance,date_prevue,creneau,technicien_id,canal').eq('id', iid).single();
  console.log('intervention:', it.data);
}
process.exit(0);


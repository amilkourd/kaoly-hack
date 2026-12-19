// Sonde : la route /call/token (prod par défaut) donne une room où Kelvin arrive et parle. Mesure les délais.
// Usage : node src/probe.ts [url-du-site] [phrase]   — supprime ensuite la ligne `appels` de la sonde.
import { Room, RoomEvent } from '@livekit/rtc-node';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
dotenv.config({ path: fileURLToPath(new URL('../../../.env.local', import.meta.url)), quiet: true });
const be = await import('./backend.ts');
const site = process.argv[2] ?? 'https://kaoly-hack.vercel.app';
const phrase = process.argv[3];
const t0 = Date.now();
const ms = () => `${Date.now() - t0} ms`;
const tok = await (await fetch(`${site}/call/token`, { method: 'POST' })).json();
console.log(`jeton ${tok.roomName} (${ms()})`);
const room = new Room();
let joined = false;
let greeted = false;
let lastUserSent = 0;
room.on(RoomEvent.ParticipantConnected, (p) => { if (!joined) { joined = true; console.log(`agent ${p.identity} dans la room (${ms()})`); } });
room.on(RoomEvent.ParticipantAttributesChanged, (c) => {
  if (c['lk.agent.state'] === 'speaking' && lastUserSent) { console.log(`1er tour : agent parle ${Date.now() - lastUserSent} ms après le message`); lastUserSent = 0; }
});
room.registerTextStreamHandler('lk.transcription', async (reader, info) => {
  if (info.identity === tok.identity) return;
  const t = await reader.readAll().catch(() => '');
  if (!greeted) { greeted = true; console.log(`accueil (${ms()}) : ${t}`); } else console.log(`Kelvin : ${t}`);
});
await room.connect(tok.serverUrl, tok.participantToken);
console.log(`connecté (${ms()})`);
for (const p of room.remoteParticipants.values()) if (!joined) { joined = true; console.log(`agent ${p.identity} déjà là (${ms()})`); }
const until = async (f: () => boolean, max: number) => { const s = Date.now(); while (!f() && Date.now() - s < max) await new Promise((r) => setTimeout(r, 100)); };
await until(() => greeted, 20000);
if (phrase) {
  await new Promise((r) => setTimeout(r, 4000));
  lastUserSent = Date.now();
  await room.localParticipant!.sendText(phrase, { topic: 'lk.chat' });
  await new Promise((r) => setTimeout(r, 15000));
}
await room.disconnect().catch(() => {});
console.log(joined ? (greeted ? 'OK' : 'agent présent mais pas d’accueil') : 'ÉCHEC : agent absent');
await new Promise((r) => setTimeout(r, 2500));
const db = be.adminDb()!;
const del = await db.from('appels').delete().eq('meta->>room', tok.roomName).select('id');
console.log(`appels de la sonde supprimés : ${del.data?.length ?? 0}`);
process.exit(0);

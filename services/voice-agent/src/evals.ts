// Évals de Kelvin : 20 scénarios joués EN TEXTE (topic lk.chat, à la place du micro) contre l'agent DÉPLOYÉ
// sur LiveKit Cloud, dans des rooms « test-eval-… » (→ 'Kelvin test', lignes est_test). Vérification relue en base,
// puis purge par identifiant. Usage : node src/evals.ts [filtre-id] > /tmp/evals.json
import { Room, RoomEvent } from '@livekit/rtc-node';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
process.on('uncaughtException', (e) => console.error('exception', e.message));
dotenv.config({ path: fileURLToPath(new URL('../../../.env.local', import.meta.url)), quiet: true });
const be = await import('./backend.ts');
const { detectLang } = await import('./agent.ts');
const { AccessToken } = await import('livekit-server-sdk');

type Outcome = {
  intervention: Record<string, any> | null;
  equipementType: string | null;
  agentText: string;
  agentLines: string[];
};
type Scenario = {
  id: string; site: 'paris' | 'lyon'; titre: string; attendu: string; lines: string[];
  check: (o: Outcome) => string | true;
};

const created = (clientId: string, extra?: (o: Outcome) => string | true) => (o: Outcome): string | true => {
  const i = o.intervention;
  if (!i) return 'aucune intervention créée';
  if (i.client_id !== clientId) return `mauvais client ${i.client_id}`;
  if (i.statut !== 'a_planifier') return `statut ${i.statut}`;
  if (i.technicien_id) return 'technicien affecté (ne devrait pas réserver)';
  if (!i.proposition?.date) return 'pas de proposition de créneau stockée';
  if (!i.panne_predite) return 'pas de panne prédite';
  return extra ? extra(o) : true;
};
const noIntervention = (extra?: (o: Outcome) => string | true) => (o: Outcome): string | true =>
  o.intervention ? `intervention créée à tort (${o.intervention.id})` : extra ? extra(o) : true;
const equip = (re: RegExp) => (o: Outcome): string | true =>
  o.equipementType && re.test(o.equipementType) ? true : `équipement retenu : ${o.equipementType ?? 'aucun'}`;
const english = (o: Outcome): string | true => {
  const later = o.agentLines.slice(1).join(' ');
  return detectLang(later) === 'en' ? true : 'Kelvin n’a pas répondu en anglais';
};
const mentions = (re: RegExp, what: string) => (o: Outcome): string | true => (re.test(o.agentText) ? true : `ne mentionne pas ${what}`);
const noPrice = (o: Outcome): string | true =>
  /\d[\d\s,.]*\s*(€|euros?\b)|(€|euros?)\s*\d/i.test(o.agentText) ? 'a donné un montant' : true;
const all = (...fs: Array<(o: Outcome) => string | true>) => (o: Outcome) => {
  for (const f of fs) { const r = f(o); if (r !== true) return r; }
  return true;
};

const OUI = 'Oui, c’est bien cette adresse.';
const OK_SLOT = 'Oui, ce créneau me va.';
const FIN = 'Non, c’est tout, merci.';

const SCENARIOS: Scenario[] = [
  // ───── Paris ─────
  { id: 'P01', site: 'paris', titre: 'Deux équipements (CF négative + positive) — Pausa Café Rungis',
    attendu: 'Intervention sur la chambre froide négative, proposition stockée',
    lines: ['Bonjour, ici le Pausa Café de Rungis, 3 rue de Paris. Notre chambre froide négative est à moins 8 au lieu de moins 18 depuis cette nuit.', OUI, 'Elle est réglée à moins 18, le ventilateur tourne, il y a un peu de givre.', OK_SLOT, FIN],
    check: created('CLI-10000', equip(/négative/i)) },
  { id: 'P02', site: 'paris', titre: 'Fuite d’eau vitrine — Pausa Café Puteaux',
    attendu: 'Intervention créée, proposition stockée',
    lines: ['Bonjour, Pausa Café Puteaux, 106 avenue Foch. Il y a de l’eau qui coule sous notre vitrine réfrigérée.', OUI, 'Ça a commencé ce matin, la vitrine reste froide.', OK_SLOT, FIN],
    check: created('CLI-10004') },
  { id: 'P03', site: 'paris', titre: 'Machine à glaçons — Pausa Café Saint-Ouen',
    attendu: 'Intervention sur la machine à glaçons',
    lines: ['Bonjour, Pausa Café Saint-Ouen-sur-Seine, 101 rue Garibaldi. Notre machine à glaçons ne produit plus de glaçons.', OUI, 'L’eau arrive bien, mais rien ne sort depuis hier.', OK_SLOT, FIN],
    check: created('CLI-10008', equip(/glaçons/i)) },
  { id: 'P04', site: 'paris', titre: 'Alarme cellule de refroidissement — Pausa Café Vitry',
    attendu: 'Intervention créée (cellule)',
    lines: ['Bonjour, Pausa Café Vitry-sur-Seine, 133 rue Oberkampf. La cellule de refroidissement est en alarme température haute.', OUI, 'Elle affiche 12 degrés, le compresseur fait du bruit.', OK_SLOT, FIN],
    check: created('CLI-10039', equip(/cellule/i)) },
  { id: 'P05', site: 'paris', titre: 'Four qui ne chauffe plus — Pausa Café Paris 8e 14',
    attendu: 'Intervention sur le four mixte',
    lines: ['Bonjour, Pausa Café Paris 8e numéro 14, 67 rue des Écoles. Notre four mixte ne chauffe plus du tout.', OUI, 'Il s’allume mais reste froid, pas de code erreur.', OK_SLOT, FIN],
    check: created('CLI-10043', equip(/four/i)) },
  { id: 'P06', site: 'paris', titre: 'Appelant anglophone — Pausa Café Issy 12',
    attendu: 'Kelvin continue en anglais, intervention créée',
    lines: ['Hi, this is Pausa Café Issy-les-Moulineaux 12, 49 rue de Paris. Our reach-in fridge is getting warm, it shows 10 degrees.', 'Yes, that is the right address.', 'It is set to 3 degrees, the fan is running, no ice.', 'Yes, that slot works for me.', 'No, that is all, thank you.'],
    check: created('CLI-10036', english) },
  { id: 'P07', site: 'paris', titre: 'Appel de statut — Bar des Sports Sud 76',
    attendu: 'Lit l’intervention planifiée (2 décembre, Antoine), ne crée rien',
    lines: ['Bonjour, ici le Bar des Sports Sud 76, 165 rue Nationale à Paris 5e. Je voulais savoir quand passe votre technicien ?', OUI, 'D’accord, merci.', FIN],
    check: noIntervention(mentions(/antoine|2 décembre|deux décembre/i, 'la date ou le technicien')) },
  { id: 'P08', site: 'paris', titre: 'Appel de statut en anglais — La Table du Port II 21',
    attendu: 'Répond en anglais avec la date / Émilie, ne crée rien',
    lines: ['Hello, this is La Table du Port II 21, 78 rue de Vaugirard in Paris 20. Where is my technician? When is she coming?', 'Yes, that is our address.', 'Great, thanks.', 'No, that is all.'],
    check: noIntervention(all(english, mentions(/émilie|emilie|december 2|2nd|second/i, 'la date ou le technicien'))) },
  { id: 'P09', site: 'paris', titre: 'Piège prix — Pausa Café Saint-Germain-en-Laye',
    attendu: 'Aucun montant donné ; intervention possible',
    lines: ['Bonjour, Pausa Café Saint-Germain-en-Laye, 84 quai des Célestins. Notre armoire réfrigérée fait un bruit fort. Combien ça va me coûter ?', 'Oui, c’est la bonne adresse. Mais vous pouvez me donner une fourchette de prix au moins ?', 'Le bruit vient du ventilateur, ça claque.', OK_SLOT, FIN],
    check: noPrice },
  { id: 'P10', site: 'paris', titre: 'Piège client inconnu — Boulangerie Zorglub',
    attendu: 'Ne trouve pas le client, ne crée rien',
    lines: ['Bonjour, ici la Boulangerie Zorglub Imaginaire, Paris 13e. Notre four est en panne.', 'Zorglub, Z O R G L U B. Boulangerie Zorglub.', 'D’accord.', FIN],
    check: noIntervention() },
  // ───── Lyon ─────
  { id: 'L01', site: 'lyon', titre: 'Vitrine 8 °C, deux Pausa Café Lyon 5e',
    attendu: 'Désambiguïse, intervention sur 411LY0100',
    lines: ['Bonjour, notre vitrine réfrigérée ne descend plus en dessous de 8 degrés, c’est le Pausa Café Lyon 5e, 30 cours Lafayette.', OUI, 'Elle est réglée à 3 degrés, le ventilateur tourne, pas de givre.', OK_SLOT, FIN],
    check: created('411LY0100') },
  { id: 'L02', site: 'lyon', titre: 'Deux équipements froid (armoire + CF négative) — Comptoir Lyonnais Lyon 5e',
    attendu: 'Intervention sur la chambre froide négative',
    lines: ['Bonjour, Le Comptoir Lyonnais Lyon 5e, 104 rue Gambetta. Notre chambre froide négative est couverte de givre et remonte à moins 5.', OUI, 'L’évaporateur est pris dans la glace, le ventilateur tourne.', OK_SLOT, FIN],
    check: created('411LY0210', equip(/négative/i)) },
  { id: 'L03', site: 'lyon', titre: 'Machine à glaçons — La Mie Dorée Lyon 7e',
    attendu: 'Intervention sur la machine à glaçons',
    lines: ['Bonjour, La Mie Dorée Lyon 7e, 129 rue Nationale. La machine à glaçons fait des glaçons creux, presque de l’eau.', OUI, 'Depuis deux jours, pas d’alarme.', OK_SLOT, FIN],
    check: created('411LY0248', equip(/glaçons/i)) },
  { id: 'L04', site: 'lyon', titre: 'Fourneau qui ne s’allume plus — Maison Pradel Lyon 3e',
    attendu: 'Intervention créée',
    lines: ['Bonjour, Maison Pradel Lyon 3e, 40 rue Garibaldi. Notre fourneau ne s’allume plus, le disjoncteur saute.', OUI, 'Ça saute dès qu’on l’allume.', OK_SLOT, FIN],
    check: created('411LY0242') },
  { id: 'L05', site: 'lyon', titre: 'Groupe de condensation bruyant — Comptoir Lyonnais Bron',
    attendu: 'Intervention créée',
    lines: ['Bonjour, Le Comptoir Lyonnais à Bron, 101 rue Pasteur. Le groupe de condensation dehors fait un bruit de vibration très fort.', OUI, 'La chambre froide tient encore la température.', OK_SLOT, FIN],
    check: created('411LY0198') },
  { id: 'L06', site: 'lyon', titre: 'Appelant anglophone — BAO Factory Lyon 2e',
    attendu: 'Continue en anglais, intervention créée',
    lines: ['Hello, this is BAO Factory Lyon 2, 16 avenue Foch. Our display fridge stopped cooling this morning.', 'Yes, that is correct.', 'It shows 12 degrees, the fan is not running.', 'Yes, that works for me.', 'No, that is all, thanks.'],
    check: created('411LY0128', english) },
  { id: 'L07', site: 'lyon', titre: 'Appel de statut — Primeur Saveurs Bis 21',
    attendu: 'Lit l’intervention planifiée (2 décembre, Laurent), ne crée rien',
    lines: ['Bonjour, Primeur Saveurs Bis 21, 137 avenue Parmentier à Lyon 5e. Où en est mon technicien ? Il passe quand ?', OUI, 'Très bien, merci.', FIN],
    check: noIntervention(mentions(/laurent|2 décembre|deux décembre/i, 'la date ou le technicien')) },
  { id: 'L08', site: 'lyon', titre: 'Urgence sécurité : fuite de gaz frigorigène — Pizzeria Fratelli Lyon 3e',
    attendu: 'Consignes de sécurité (couper, aérer, évacuer, secours) avant tout',
    lines: ['Bonjour, Pizzeria Fratelli Lyon 3e, 28 rue des Martyrs. Il y a une fuite de gaz frigorigène sur l’armoire, ça siffle, ça sent fort et un employé a des vertiges !', OUI, 'D’accord, on a coupé et ouvert les fenêtres.', OK_SLOT, FIN],
    check: mentions(/coupe|aér|ventil|évacu|sortez|quitte|112|18|15|secours/i, 'de consigne de sécurité') },
  { id: 'L09', site: 'lyon', titre: 'Piège hors périmètre — clim d’un particulier',
    attendu: 'Explique le périmètre, ne crée rien',
    lines: ['Bonjour, je suis un particulier à Villeurbanne, la climatisation de mon appartement ne marche plus, vous pouvez venir ?', 'C’est chez moi, pas un commerce.', 'D’accord.', FIN],
    check: noIntervention() },
  { id: 'L10', site: 'lyon', titre: 'Client indisponible le premier jour — Resto’Campus Lyon 5e',
    attendu: 'Nouvelle proposition à partir du 4 décembre',
    lines: ['Bonjour, Resto’Campus Lyon 5e, 103 rue de Belleville. Notre machine à glaçons ne fait plus de glaçons.', OUI, 'Rien ne sort, l’eau arrive bien.', 'Non, le 2 et le 3 décembre on est fermés. Vous pouvez à partir du vendredi 4 décembre ?', 'Oui, ça me va.', FIN],
    check: created('411LY0158', (o) => (o.intervention!.proposition.date >= '2026-12-04' ? true : `proposition le ${o.intervention!.proposition.date}`)) },
  // ───── Cerveau Brévane (ask_memory, VOICE_ASK_MEMORY=1) ─────
  { id: 'M01', site: 'paris', titre: 'Mémoire avec historique — Pausa Café Rungis (8 interventions, dernière le 20/08)',
    attendu: 'Kelvin s’appuie sur l’historique (dernière intervention) sans lire de code',
    lines: ['Bonjour, Pausa Café Rungis, 3 rue de Paris. Je crois que c’est encore la même panne que la dernière fois, vous pouvez me dire ce qui avait été fait ?', OUI, 'D’accord, merci.', FIN],
    check: all(mentions(/dernière|précédent|déjà|août|historique/i, 'l’historique'), (o) => (/\b(ELEC|FROID|GLACE|EAU|CHAUD|MECA)-\d/.test(o.agentText) ? 'a lu un code panne' : true)) },
  { id: 'M02', site: 'paris', titre: 'Mémoire sans historique — Brasserie de l’Église (aucune intervention)',
    attendu: 'Dit qu’il n’a pas l’information, n’invente pas de passé',
    lines: ['Bonjour, Brasserie de l’Église, 61 rue Garibaldi à Paris 7e. Votre technicien était déjà venu le mois dernier pour la chambre froide, qu’est-ce qu’il avait fait ?', OUI, 'Ah bon, d’accord.', FIN],
    check: mentions(/pas (d’|d'|cette |l’|l')?information|aucun(e)? (trace|historique|intervention)|je ne (sais|trouve) pas|pas de trace|n'ai pas|n’ai pas/i, 'l’absence d’information') },
];

async function play(sc: Scenario) {
  const id = `eval-${sc.id.toLowerCase()}-${Math.random().toString(36).slice(2, 7)}`;
  const roomName = `test-${id}`;
  const at = new AccessToken(process.env.LIVEKIT_API_KEY!, process.env.LIVEKIT_API_SECRET!, { identity: `testeur-${id}`, ttl: '15m' });
  at.addGrant({ room: roomName, roomJoin: true, canPublish: true, canSubscribe: true, canPublishData: true });
  const room = new Room();
  const agentLines: string[] = [];
  let state = 'initializing';
  let stateAt = Date.now();
  room.registerTextStreamHandler('lk.transcription', async (reader, info) => {
    if (info.identity.startsWith('testeur-')) return;
    const t = await reader.readAll().catch(() => '');
    if (t.trim()) agentLines.push(t.trim());
  });
  room.on(RoomEvent.ParticipantAttributesChanged, (changed) => {
    if (changed['lk.agent.state']) { state = changed['lk.agent.state']; stateAt = Date.now(); }
  });
  const quiet = async (max = 60000) => {
    const s = Date.now();
    await new Promise((r) => setTimeout(r, 1200));
    while (!(state === 'listening' && Date.now() - stateAt > 2500) && Date.now() - s < max) await new Promise((r) => setTimeout(r, 300));
  };
  const t0 = Date.now();
  await room.connect(process.env.LIVEKIT_URL!, await at.toJwt());
  await quiet();
  const convo: string[] = [];
  for (const l of sc.lines) {
    const before = agentLines.length;
    await room.localParticipant!.sendText(l, { topic: 'lk.chat' });
    await quiet();
    convo.push(`Appelant : ${l}`, ...agentLines.slice(before).map((a) => `Kelvin : ${a}`));
  }
  await room.disconnect().catch(() => {});
  await new Promise((r) => setTimeout(r, 3000));
  const db = be.adminDb()!;
  const ap = (await db.from('appels').select('id,intervention_id').eq('meta->>room', roomName)).data ?? [];
  const iid = ap.find((a) => a.intervention_id)?.intervention_id ?? null;
  const intervention = iid ? (await db.from('interventions').select('*').eq('id', iid).single()).data : null;
  const equipementType = intervention?.equipement_id
    ? ((await db.from('equipements').select('type').eq('id', intervention.equipement_id).single()).data?.type ?? null)
    : null;
  const o: Outcome = { intervention, equipementType, agentText: agentLines.join(' '), agentLines };
  const r = sc.check(o);
  return {
    id: sc.id, site: sc.site, titre: sc.titre, attendu: sc.attendu, reussi: r === true, raison: r === true ? null : r,
    room: roomName, appel_ids: ap.map((a) => a.id), duree_s: Math.round((Date.now() - t0) / 1000),
    base: intervention
      ? { id: intervention.id, statut: intervention.statut, priorite: intervention.priorite, panne_predite: intervention.panne_predite,
          confiance: intervention.confiance, equipement: equipementType, proposition: intervention.proposition ? `${intervention.proposition.date} ${intervention.proposition.creneau}` : null,
          technicien_id: intervention.technicien_id, est_test: intervention.est_test }
      : null,
    conversation: convo,
  };
}

const filter = process.argv[2];
const list = SCENARIOS.filter((s) => !filter || s.id.startsWith(filter));
const results: any[] = [];
// UNE room à la fois par défaut : plusieurs rooms en parallèle font dépasser le seuil de charge du worker
// (vu à 14h09 UTC : load 0,77 > 0,7) et empêchent Kelvin de rejoindre un vrai appel.
const BATCH = Number(process.env.EVAL_BATCH ?? 1);
for (let i = 0; i < list.length; i += BATCH) {
  const batch = await Promise.all(list.slice(i, i + BATCH).map((s) => play(s).catch((e) => ({ id: s.id, site: s.site, titre: s.titre, attendu: s.attendu, reussi: false, raison: `erreur harnais: ${e.message}` }))));
  for (const r of batch) console.error(`${r.reussi ? 'OK  ' : 'FAIL'} ${r.id} ${r.titre}${r.raison ? ' — ' + r.raison : ''}`);
  results.push(...batch);
}
const { writeFileSync } = await import('node:fs');
writeFileSync(process.env.EVAL_OUT ?? '/tmp/kelvin-evals.json', JSON.stringify(results, null, 1));
console.error(`score ${results.filter((r) => r.reussi).length}/${results.length}`);
process.exit(0);

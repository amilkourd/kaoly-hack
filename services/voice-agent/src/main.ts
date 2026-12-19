// Agent vocal Brévane — LiveKit Agents (Node). Dispatch automatique : rejoint chaque room créée
// (bouton « Appeler l'agent » de /call, ou appel SIP entrant).
// Usage : node src/main.ts dev | start | download-files   (LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET requis)
import { ServerOptions, cli, defineAgent, inference, voice } from '@livekit/agents';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { type CallState, createAgent, models } from './agent.ts';
import { openAppel, updateAppel } from './backend.ts';

// En local : .env.local du service, sinon celui de la racine du monorepo. En ligne : secrets LiveKit Cloud.
dotenv.config({ path: '.env.local', quiet: true });
dotenv.config({ path: fileURLToPath(new URL('../../../.env.local', import.meta.url)), quiet: true });

export default defineAgent({
  entry: async (ctx) => {
    await ctx.connect();
    const caller = await ctx.waitForParticipant();
    // kind 3 = SIP dans le protocole LiveKit ; attribut sip.phoneNumber posé par LiveKit SIP
    const isSip = caller.identity.startsWith('sip_') || Boolean(caller.attributes?.['sip.phoneNumber']);
    const canal: CallState['canal'] = isSip ? 'telephone' : 'voix';
    const startedAt = Date.now();

    const appelId = await openAppel(canal, isSip ? (caller.attributes?.['sip.phoneNumber'] ?? null) : null, {
      room: ctx.room.name,
      participant: caller.identity,
      source: isSip ? 'sip' : 'navigateur',
    });

    const transcript: string[] = [];
    let flushTimer: NodeJS.Timeout | null = null;
    const flush = () => updateAppel(appelId, { transcript: transcript.join('\n') });
    const scheduleFlush = () => {
      if (flushTimer) return;
      flushTimer = setTimeout(() => {
        flushTimer = null;
        void flush();
      }, 1500);
    };

    const state: CallState = {
      appelId,
      canal,
      clientId: null,
      interventionId: null,
      symptome: null,
      onEvent: (e) => {
        // visible en direct sur /call (attributs du participant agent) — uniquement des faits renvoyés par la base
        const attrs: Record<string, string> = { [`brevane.${e.type}`]: JSON.stringify(e.data) };
        ctx.room.localParticipant?.setAttributes(attrs).catch(() => {});
        if (e.type === 'client') void updateAppel(appelId, { client_id: e.data.client_id });
        if (e.type === 'intervention') void updateAppel(appelId, { intervention_id: e.data.intervention_id, symptome: state.symptome });
      },
    };

    const m = models();
    const session = new voice.AgentSession({
      stt: m.stt,
      tts: m.tts,
      turnHandling: {
        turnDetection: new inference.TurnDetector(),
        preemptiveGeneration: { enabled: true },
      },
    });

    session.on(voice.AgentSessionEventTypes.ConversationItemAdded, (ev) => {
      const item = ev.item;
      if (item.type !== 'message') return;
      const text = item.textContent?.trim();
      if (!text) return;
      transcript.push(`${item.role === 'user' ? 'Client' : 'Agent'} : ${text}`);
      scheduleFlush();
    });

    ctx.addShutdownCallback(async () => {
      if (flushTimer) clearTimeout(flushTimer);
      await updateAppel(appelId, {
        transcript: transcript.join('\n'),
        ended_at: new Date().toISOString(),
        duree_sec: Math.round((Date.now() - startedAt) / 1000),
        symptome: state.symptome,
        client_id: state.clientId,
        intervention_id: state.interventionId,
      });
    });

    await session.start({ agent: createAgent(state), room: ctx.room });
    await ctx.room.localParticipant?.setAttributes({ 'brevane.appel': JSON.stringify({ appel_id: appelId, canal }) }).catch(() => {});

    session.generateReply({
      instructions:
        'Salue en une phrase : « Brévane, bonjour, je suis l’assistant de l’accueil dépannage. » puis demande le nom de l’établissement et la ville.',
    });
  },
});

cli.runApp(new ServerOptions({ agent: fileURLToPath(import.meta.url) }));

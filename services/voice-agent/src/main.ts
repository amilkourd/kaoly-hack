// Agent vocal Brévane — LiveKit Agents (Node). Dispatch automatique : rejoint chaque room créée
// (bouton « Appeler l'agent » de /call, ou appel SIP entrant).
// Usage : node src/main.ts dev | start | download-files   (LIVEKIT_URL / LIVEKIT_API_KEY / LIVEKIT_API_SECRET requis)
import { ServerOptions, cli, defineAgent, inference, voice } from '@livekit/agents';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { type CallState, type Lang, VOICES, activeLlmName, createAgent, detectLang, models } from './agent.ts';
import { agentIdForRoom, openAppel, updateAppel } from './backend.ts';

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

    const agentId = agentIdForRoom(ctx.room.name ?? '');
    const appelId = await openAppel(agentId, canal, isSip ? (caller.attributes?.['sip.phoneNumber'] ?? null) : null, {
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
      agent: agentId,
      appelId,
      canal,
      clientId: null,
      site: null,
      interventionId: null,
      symptome: null,
      diagnostic: null,
      onEvent: (e) => {
        // visible en direct sur /call (attributs du participant agent) — uniquement des faits renvoyés par la base
        const attrs: Record<string, string> = { [`brevane.${e.type}`]: JSON.stringify(e.data) };
        ctx.room.localParticipant?.setAttributes(attrs).catch(() => {});
        if (e.type === 'client') void updateAppel(appelId, { client_id: e.data.client_id });
        if (e.type === 'intervention') void updateAppel(appelId, { intervention_id: e.data.intervention_id, symptome: state.symptome });
      },
    };

    const m = models();
    console.log(`[voice-agent] LLM actif : ${activeLlmName()}`);
    const session = new voice.AgentSession({
      stt: m.stt,
      llm: m.llm,
      tts: m.tts,
      turnHandling: {
        turnDetection: new inference.TurnDetector(),
        preemptiveGeneration: { enabled: true },
      },
    });

    // Voix selon la langue de l'appelant : on bascule avant que Kelvin ne réponde au tour.
    let lang: Lang = 'en';
    let sttLang: string | null = null;
    session.on(voice.AgentSessionEventTypes.UserInputTranscribed, (ev) => {
      if (ev.isFinal && ev.language) sttLang = String(ev.language);
    });
    session.on(voice.AgentSessionEventTypes.ConversationItemAdded, (ev) => {
      const item = ev.item;
      if (item.type !== 'message') return;
      const text = item.textContent?.trim();
      if (!text) return;
      if (item.role === 'user') {
        const l = detectLang(text, sttLang);
        sttLang = null;
        if (l && l !== lang) {
          lang = l;
          m.tts.updateOptions({ voice: VOICES[l], language: l as never });
          console.log(`[voice-agent] voix → ${l}`);
          ctx.room.localParticipant?.setAttributes({ 'brevane.langue': l }).catch(() => {});
        }
      }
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
        'Say exactly, in English: "Hi, I\'m Kelvin, Frost\'s AI assistant. What\'s happening with your equipment?"',
    });
  },
});

cli.runApp(new ServerOptions({ agent: fileURLToPath(import.meta.url) }));

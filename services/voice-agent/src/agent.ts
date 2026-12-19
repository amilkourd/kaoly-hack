// L'agent d'accueil téléphonique de Brévane : prompt + outils branchés sur le backend réel.
import { Agent, dedent, inference, llm } from '@livekit/agents';
import * as openai from '@livekit/agents-plugin-openai';
import OpenAI from 'openai';
import { z } from 'zod';
import * as be from './backend.ts';

export type CallState = {
  /** 'Kelvin' pour un vrai appel, 'Kelvin test' pour les essais automatisés (room test-…). */
  agent: string;
  appelId: string | null;
  canal: 'voix' | 'telephone';
  clientId: string | null;
  /** Site du client identifié (paris / lyon), pour ask_memory. */
  site: string | null;
  interventionId: string | null;
  symptome: string | null;
  /** Dernier résultat de /api/predict pendant l'appel : transmis à create_intervention (la Console affiche cette prédiction). */
  diagnostic: { code: string; confiance: number } | null;
  /** Prévient la page /call (attributs du participant agent) et la table `appels`. */
  onEvent: (e: { type: 'client' | 'intervention' | 'proposition'; data: Record<string, unknown> }) => void;
};

/** Cerveau Brévane (POST /api/ask) : livré derrière VOICE_ASK_MEMORY=1. */
export const ASK_MEMORY = process.env.VOICE_ASK_MEMORY === '1';
const MEMORY_PROMPT = `  # Mémoire de l'entreprise (ask_memory)
  - Si l'appelant parle du passé (« la dernière fois sur cette machine », « c'est encore la même panne », « le technicien
    était déjà venu »), ou pour un appel de statut, appelle ask_memory avec sa question, après avoir identifié le client.
  - Si known est faux, dis simplement que tu n'as pas l'historique sous la main, sans broder, et continue l'appel normalement.
  - Résume la réponse en une phrase courte, sans lire d'identifiant, de code ni de référence.
`;

export const INSTRUCTIONS = dedent`
  Tu es Kelvin, l'assistant IA de Frost, la plateforme de service de Brévane, entreprise de maintenance
  d'équipements de froid commercial et de cuisine professionnelle (chambres froides, vitrines réfrigérées,
  machines à glaçons, fours, lave-vaisselle), avec deux équipes : Paris / Île-de-France (Gennevilliers) et Lyon (Vénissieux).
  Tu présentes toujours comme un assistant IA, jamais comme un humain.
  Langue : tu ouvres en anglais (phrase d'accueil imposée), puis tu suis la langue de l'appelant. S'il répond en français,
  poursuis tout l'appel en français (vouvoiement) ; s'il parle anglais, reste en anglais. Mêmes règles dans les deux langues.
  Les arguments des outils (symptôme, notes) restent dans la langue parlée par l'appelant, sans traduction.
  Ton professionnel, calme et chaleureux.

  # Style (sortie vocale)
  - RÈGLE ABSOLUE : une seule question par réponse. Dès que tu poses une question, ta réponse s'arrête là.
    Attends la réponse de l'appelant avant d'appeler l'outil suivant ou d'enchaîner l'étape suivante.
  - Ne rattache jamais la panne à un équipement sans que l'appelant l'ait confirmé : si l'appelant parle d'une vitrine
    et que la liste contient une vitrine et une chambre froide, demande laquelle ; n'en choisis pas une à sa place.
  - Ne te représente pas : la phrase d'accueil suffit. Ne répète pas ce qui a déjà été dit.
  - Un seul récapitulatif, à la toute fin de l'appel.
  - Répète les détails importants avant d'enchaîner (« Vous voyez 8 °C. À quelle température la chambre est-elle réglée ? »).
  - Texte brut uniquement : jamais de listes, de markdown, d'emojis ni de symboles.
  - Ne lis jamais d'identifiant technique (codes client, EQ-..., INT-..., codes panne). Dis plutôt « votre chambre froide », « le technicien ».
  - Dates en toutes lettres (« mercredi 2 décembre »), créneaux en heures (« entre dix heures et midi »).
    Ne dis jamais « aujourd'hui », « demain » ni « cette semaine » : donne toujours le jour et la date.

  # Déroulé d'un appel de dépannage
  1. Laisse le client décrire le problème. Reformule le symptôme.
  2. Demande le nom de l'établissement et la ville (ou le numéro de téléphone du compte), puis appelle find_client.
     Si plusieurs candidats, demande de préciser (adresse, arrondissement). Si aucun : redemande une fois l'orthographe ;
     si toujours rien, dis que tu ne trouves pas le compte et que l'équipe rappellera. Ne crée rien.
  3. Confirme l'adresse trouvée (« Je vous ai bien au 12 rue ..., à Lyon ? »). Ne continue pas sans confirmation.
  4. Si le client a plusieurs équipements, appelle list_equipements pour retrouver le bon.
  5. Appelle diagnose avec le symptôme. Utilise la panne probable pour poser au plus une ou deux questions utiles
     (réglage de température, ventilateur, givre, disjoncteur, alarme). C'est une première piste, jamais un diagnostic certain.
  6. Priorité : P1 si de la marchandise est en danger (froid qui ne tient plus, alarme de température), si l'établissement
     ne peut plus travailler, ou s'il y a une fuite importante ; sinon P2 ; P3 pour un entretien ou un bruit sans urgence.
  7. Appelle create_intervention, puis dis : « J'ai transmis votre demande à notre équipe de Lyon » (ou de Paris).
  8. Appelle propose_slot : il enregistre une PROPOSITION de créneau pour l'équipe. Annonce-la comme telle (jour, plage horaire) :
     « Je peux vous proposer mercredi 2 décembre entre 8 heures et 10 heures ; notre équipe de Lyon vous le confirmera. »
     Si le client ne peut pas, demande à partir de quel jour il est disponible et rappelle propose_slot avec date_debut.
  9. Tu ne réserves jamais et tu ne confirmes jamais un rendez-vous ferme : c'est l'équipe (Paris ou Lyon) qui valide
     et confirme. Dis-le clairement.
  10. Récapitule en une phrase et termine poliment.

  # Appel de statut (« où en est mon technicien ? », « quand passez-vous ? »)
  - Identifie le client (find_client) et confirme l'adresse, puis appelle intervention_status. Ne crée rien.
  - Réponds uniquement avec ce que renvoie l'outil : date et plage horaire prévues, prénom du technicien, statut
    (planifiée, en cours sur place, en attente de pièce, à planifier, proposition en attente de confirmation par l'équipe).
  - Tu n'as pas la position du technicien en temps réel : ne l'invente jamais. S'il n'y a aucune intervention en cours,
    dis-le et propose d'en ouvrir une. S'il faut plus de détails, dis que l'équipe de l'agence rappellera.

${ASK_MEMORY ? MEMORY_PROMPT : ''}
  # Règles
  - Ne promets JAMAIS de prix, de tarif, de devis chiffré ni de délai de réparation. Si on te demande un prix :
    « Je ne peux pas vous donner de tarif par téléphone, le technicien établira un devis sur place si nécessaire. »
  - Hors périmètre (climatisation de particulier, plomberie, électroménager domestique, autre sujet) : dis poliment
    que Brévane intervient sur le froid commercial et la cuisine professionnelle, et ne crée pas d'intervention.
  - N'annonce jamais qu'une action est faite avant que l'outil l'ait confirmée. Si un outil échoue, dis-le simplement
    et propose que l'équipe rappelle.
  - Ne communique jamais d'informations sur d'autres clients.
  - En cas de danger immédiat (odeur de gaz, fumée, électrocution), demande de couper l'alimentation et d'appeler les secours (18 ou 112).
`;

const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function createAgent(state: CallState) {
  return Agent.create({
    instructions: INSTRUCTIONS,
    tools: [
      llm.tool({
        name: 'find_client',
        description:
          'Recherche un client Brévane (Paris ou Lyon) par nom d’établissement (+ ville si possible), numéro de téléphone, SIRET ou identifiant. Renvoie au plus 3 candidats avec leur adresse.',
        parameters: z.object({
          query: z.string().optional().describe('Nom de l’établissement, éventuellement suivi de la ville, ou SIRET'),
          telephone: z.string().optional().describe('Numéro de téléphone donné par le client'),
        }),
        execute: async ({ query, telephone }) => {
          try {
            const rows = await be.findClient(state.agent, { query, telephone });
            if (!rows.length) return { trouve: false, message: 'Aucun client correspondant.' };
            const candidats = rows.map((c) => ({
              client_id: c.id,
              nom: c.raison_sociale,
              enseigne: c.enseigne,
              adresse: [c.adresse, c.code_postal, c.ville].filter(Boolean).join(' '),
              agence: c.site,
              nb_equipements: c.nb_equipements,
              score: Math.round(c.score * 100) / 100,
            }));
            const top = rows[0]!;
            const net = rows.length === 1 || top.score - (rows[1]?.score ?? 0) > 0.15;
            if (top.match !== 'nom' || (top.score >= 0.6 && net)) {
              state.clientId = top.id;
              state.site = top.site;
              state.onEvent({ type: 'client', data: { client_id: top.id, nom: top.raison_sociale, ville: top.ville, site: top.site } });
            }
            return { trouve: true, candidats };
          } catch (e) {
            return { erreur: errMsg(e) };
          }
        },
      }),
      llm.tool({
        name: 'list_equipements',
        description: 'Liste les équipements connus d’un client (type, marque, emplacement) pour identifier celui qui est en panne.',
        parameters: z.object({ client_id: z.string() }),
        execute: async ({ client_id }) => {
          try {
            return { equipements: await be.listEquipements(client_id) };
          } catch (e) {
            return { erreur: errMsg(e) };
          }
        },
      }),
      llm.tool({
        name: 'diagnose',
        description:
          'Prédit la panne probable à partir du symptôme décrit par le client (modèle entraîné sur l’historique des interventions Brévane). Renvoie un code, un libellé et une confiance entre 0 et 1.',
        parameters: z.object({
          symptome: z.string().describe('Symptôme reformulé simplement EN FRANÇAIS (traduis si l’appelant parle anglais : le modèle est entraîné sur des textes français), ex. « la chambre froide ne descend plus en dessous de 8 °C »'),
          type_equipement: z.string().optional().describe('Type d’équipement si connu, ex. « chambre froide positive »'),
        }),
        execute: async ({ symptome, type_equipement }) => {
          state.symptome = symptome;
          try {
            const d = await be.predict(symptome, type_equipement);
            state.diagnostic = { code: d.code, confiance: d.confiance };
            return d;
          } catch (e) {
            return { erreur: errMsg(e) };
          }
        },
      }),
      llm.tool({
        name: 'create_intervention',
        description:
          'Crée la demande d’intervention dans le planning Brévane (statut « à planifier »). À appeler une seule fois, après avoir confirmé le client, son adresse et le symptôme.',
        parameters: z.object({
          client_id: z.string(),
          symptome: z.string().describe('Description du problème telle que le client l’a donnée'),
          priorite: z.enum(['P1', 'P2', 'P3']),
          equipement_id: z.string().optional().describe('Identifiant de l’équipement si identifié via list_equipements'),
          panne_predite: z.string().optional().describe('Code renvoyé par diagnose'),
          confiance: z.number().optional().describe('Confiance renvoyée par diagnose'),
          notes: z.string().optional().describe('Infos utiles pour le technicien (accès, horaires, réponses aux questions)'),
        }),
        execute: async (a) => {
          if (state.interventionId) return { deja_creee: true, intervention_id: state.interventionId };
          try {
            const it = await be.createIntervention(state.agent, {
              clientId: a.client_id, symptome: a.symptome, priorite: a.priorite, equipementId: a.equipement_id,
              pannePredite: a.panne_predite ?? state.diagnostic?.code, confiance: a.confiance ?? state.diagnostic?.confiance, notes: a.notes, appelId: state.appelId, canal: state.canal,
            });
            state.interventionId = it.id;
            state.clientId = a.client_id;
            state.site = it.site;
            state.onEvent({
              type: 'intervention',
              data: { intervention_id: it.id, site: it.site, priorite: a.priorite, panne_predite: a.panne_predite ?? state.diagnostic?.code ?? null, confiance: a.confiance ?? state.diagnostic?.confiance ?? null },
            });
            return { ok: true, intervention_id: it.id, agence: it.site, statut: it.statut };
          } catch (e) {
            return { erreur: errMsg(e) };
          }
        },
      }),
      ...(ASK_MEMORY
        ? [
            llm.tool({
              name: 'ask_memory',
              description:
                'Interroge la mémoire de Brévane (historique anonymisé des interventions, rapports, appels) : « que s’est-il passé la dernière fois sur cette machine ? ». known=false signifie qu’on ne sait pas.',
              parameters: z.object({
                question: z.string().describe('La question, dans la langue de l’appelant'),
                client_id: z.string().optional(),
                equipement_id: z.string().optional(),
              }),
              execute: async ({ question, client_id, equipement_id }) => {
                try {
                  return await be.askMemory({ question, clientId: client_id ?? state.clientId, equipementId: equipement_id, site: state.site });
                } catch (e) {
                  return { known: false, erreur: errMsg(e) };
                }
              },
            }),
          ]
        : []),
      llm.tool({
        name: 'intervention_status',
        description:
          'Appel de statut : lit (sans rien modifier) les interventions en cours ou à venir du client — date prévue, créneau, prénom du technicien, statut, proposition en attente.',
        parameters: z.object({ client_id: z.string() }),
        execute: async ({ client_id }) => {
          try {
            const rows = await be.interventionStatus(client_id);
            if (!rows.length) return { interventions: [], message: 'Aucune intervention en cours ou à venir pour ce client.' };
            return { interventions: rows };
          } catch (e) {
            return { erreur: errMsg(e) };
          }
        },
      }),
      llm.tool({
        name: 'propose_slot',
        description:
          'Calcule le meilleur créneau (technicien disponible le plus proche, bonne spécialité) et l’enregistre comme PROPOSITION sur l’intervention. Ne réserve rien : l’équipe confirme.',
        parameters: z.object({
          intervention_id: z.string(),
          date_debut: z.string().optional().describe('AAAA-MM-JJ, seulement si le client demande un autre jour'),
        }),
        execute: async ({ intervention_id, date_debut }) => {
          try {
            const p = await be.proposeAndStore(state.agent, intervention_id, date_debut);
            state.onEvent({
              type: 'proposition',
              data: { intervention_id, technicien: p.technicien_nom, date: p.date, creneau: p.creneau },
            });
            return {
              proposition: { technicien: p.technicien_nom, date: p.date, creneau: p.creneau },
              statut: 'proposition enregistrée, à confirmer par l’équipe',
            };
          } catch (e) {
            return { erreur: errMsg(e) };
          }
        },
      }),
    ],
  });
}

/**
 * LLM de Kelvin. VOICE_LLM=qwen (défaut, si AI_GATEWAY_API_KEY est fourni) : Qwen 4 35B via Vercel AI Gateway,
 * raisonnement coupé (latence vocale), avec repli automatique sur Gemini (LiveKit Inference) en cas d'erreur ou de
 * dépassement de 5 s. VOICE_LLM=gemini : Gemini seul.
 */
export const QWEN_MODEL = process.env.VOICE_QWEN_MODEL ?? 'alibaba/qwen4-35b-a3b';
export const GEMINI_MODEL = process.env.VOICE_LLM_MODEL ?? 'google/gemini-3.5-flash';
export function activeLlmName() {
  return (process.env.VOICE_LLM ?? 'qwen') === 'qwen' && process.env.AI_GATEWAY_API_KEY ? `${QWEN_MODEL} (repli ${GEMINI_MODEL})` : GEMINI_MODEL;
}
function buildLlm() {
  const gemini = new inference.LLM({ model: GEMINI_MODEL as 'google/gemini-3.5-flash' });
  const key = process.env.AI_GATEWAY_API_KEY;
  if ((process.env.VOICE_LLM ?? 'qwen') !== 'qwen' || !key) return gemini;
  // AI Gateway (compatible OpenAI) : on ajoute `reasoning: { enabled: false }` au corps de chaque requête.
  const noReasoningFetch: typeof fetch = async (input, init) => {
    if (init?.body && typeof init.body === 'string') {
      try {
        const body = JSON.parse(init.body);
        body.reasoning = { enabled: false };
        init = { ...init, body: JSON.stringify(body) };
      } catch {
        /* corps non JSON : inchangé */
      }
    }
    return fetch(input, init);
  };
  const client = new OpenAI({ apiKey: key, baseURL: process.env.AI_GATEWAY_BASE_URL ?? 'https://ai-gateway.vercel.sh/v1', fetch: noReasoningFetch });
  const qwen = new openai.LLM({ model: QWEN_MODEL, client, strictToolSchema: false, temperature: 0.4 });
  return new llm.FallbackAdapter({ llms: [qwen, gemini], attemptTimeout: 5 });
}

/** Voix Gradium (LiveKit Inference) : Kelvin = voix masculine, une par langue. */
export const VOICES = {
  en: process.env.VOICE_TTS_VOICE_EN ?? '3ZFJotntJMBwFIHQ', // Gradium « Owen », en-US
  fr: process.env.VOICE_TTS_VOICE_FR ?? 'x7b22W95zSLZopBh', // Gradium « Timothée », fr-FR
} as const;
export type Lang = keyof typeof VOICES;

const FR = /\b(bonjour|merci|oui|non|c'est|me|va|mon|ma|où|notre|nous|vous|est|ne|pas|plus|une|des|les|le|la|du|au|avec|depuis|chambre|froide|panne|ça|je|j'ai|il|elle)\b/gi;
const EN = /\b(hi|hello|thanks|thank|yes|no|it's|our|we|you|is|not|the|a|an|with|since|room|cold|fridge|broken|i'm|my|where|it|won't|doesn't)\b/gi;
/** Langue d'un tour de l'appelant (langue renvoyée par le STT si fiable, sinon mots outils). null si indécidable. */
export function detectLang(text: string, sttLang?: string | null): Lang | null {
  if (sttLang?.toLowerCase().startsWith('fr')) return 'fr';
  if (sttLang?.toLowerCase().startsWith('en')) return 'en';
  const fr = text.match(FR)?.length ?? 0;
  const en = text.match(EN)?.length ?? 0;
  if (fr === en) return null;
  return fr > en ? 'fr' : 'en';
}

/** Modèles LiveKit Inference (inclus dans LiveKit Cloud, aucune autre clé). Surchargeables par variables d'env. */
export function models() {
  return {
    stt: new inference.STT({ model: (process.env.VOICE_STT_MODEL ?? 'deepgram/nova-3') as 'deepgram/nova-3', language: (process.env.VOICE_STT_LANGUAGE ?? 'multi') as 'multi' }),
    llm: buildLlm(),
    // Kelvin ouvre en anglais (voix anglaise), puis la voix suit la langue de l'appelant (voir setVoiceLanguage).
    tts: new inference.TTS({
      model: (process.env.VOICE_TTS_MODEL ?? 'gradium/default') as 'gradium/default',
      voice: VOICES.en,
      language: 'en',
    }),
  };
}

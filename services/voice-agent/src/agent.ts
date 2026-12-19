// L'agent d'accueil téléphonique de Brévane : prompt + outils branchés sur le backend réel.
import { Agent, dedent, inference, llm } from '@livekit/agents';
import { z } from 'zod';
import * as be from './backend.ts';

export type CallState = {
  /** 'Kelvin' pour un vrai appel, 'Kelvin test' pour les essais automatisés (room test-…). */
  agent: string;
  appelId: string | null;
  /** Créneaux renvoyés par le dernier propose_slot. */
  slots: be.SlotProposal[];
  canal: 'voix' | 'telephone';
  clientId: string | null;
  interventionId: string | null;
  symptome: string | null;
  /** Dernier résultat de /api/predict pendant l'appel : transmis à create_intervention (la Console affiche cette prédiction). */
  diagnostic: { code: string; confiance: number } | null;
  /** Prévient la page /call (attributs du participant agent) et la table `appels`. */
  onEvent: (e: { type: 'client' | 'intervention' | 'proposition'; data: Record<string, unknown> }) => void;
};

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
  - Une seule question à la fois, une à deux phrases courtes par réponse.
  - Répète les détails importants avant d'enchaîner (« Vous voyez 8 °C. À quelle température la chambre est-elle réglée ? »).
  - Texte brut uniquement : jamais de listes, de markdown, d'emojis ni de symboles.
  - Ne lis jamais d'identifiant technique (codes client, EQ-..., INT-..., codes panne). Dis plutôt « votre chambre froide », « le technicien ».
  - Dates en toutes lettres (« mercredi 2 décembre »), créneaux en heures (« entre dix heures et midi »).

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
  8. Appelle propose_slot et présente le premier créneau comme une PROPOSITION (jour, plage horaire, prénom du technicien) :
     « Je peux vous proposer mercredi 2 décembre entre 8 heures et 10 heures ; notre équipe de Lyon vous le confirmera. »
     Si le client refuse, propose le suivant.
  9. Dès que le client a répondu, appelle record_slot_preference avec le créneau concerné et sa réponse.
     Tu ne réserves jamais et tu ne confirmes jamais un rendez-vous ferme : c'est l'équipe (Paris ou Lyon) qui valide
     et confirme. Dis-le clairement.
  10. Récapitule en une phrase et termine poliment.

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
          symptome: z.string().describe('Symptôme reformulé simplement, ex. « la chambre froide ne descend plus en dessous de 8 °C »'),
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
      llm.tool({
        name: 'propose_slot',
        description: 'Propose les meilleurs créneaux (technicien disponible le plus proche, bonne spécialité) pour une intervention créée.',
        parameters: z.object({ intervention_id: z.string() }),
        execute: async ({ intervention_id }) => {
          try {
            const slots = await be.proposeSlot(state.agent, intervention_id);
            state.slots = slots;
            return {
              creneaux: slots.map((s) => ({
                technicien_id: s.technicien_id, technicien: s.technicien_nom, date: s.date, creneau: s.creneau,
              })),
            };
          } catch (e) {
            return { erreur: errMsg(e) };
          }
        },
      }),
      llm.tool({
        name: 'record_slot_preference',
        description:
          'Enregistre pour le bureau le créneau proposé au client (issu de propose_slot) et sa réponse. Ne réserve rien : le bureau valide et confirme.',
        parameters: z.object({
          intervention_id: z.string(),
          technicien_id: z.string(),
          date: z.string().describe('AAAA-MM-JJ, tel que renvoyé par propose_slot'),
          creneau: z.string().describe('ex. 08:00-10:00, tel que renvoyé par propose_slot'),
          accepte: z.boolean().describe('true si le client accepte ce créneau'),
        }),
        execute: async (a) => {
          const known = state.slots.find((s) => s.technicien_id === a.technicien_id && s.date === a.date && s.creneau === a.creneau);
          if (!known) return { erreur: 'Créneau inconnu : utilise exactement un créneau renvoyé par propose_slot.' };
          try {
            await be.recordProposal(state.agent, a.intervention_id, known, a.accepte, state.appelId);
            if (a.accepte) {
              state.onEvent({
                type: 'proposition',
                data: { intervention_id: a.intervention_id, technicien: known.technicien_nom, date: known.date, creneau: known.creneau },
              });
            }
            return { ok: true, enregistre: true, statut: 'à confirmer par le bureau' };
          } catch (e) {
            return { erreur: errMsg(e) };
          }
        },
      }),
    ],
  });
}

/** Modèles LiveKit Inference (inclus dans LiveKit Cloud, aucune autre clé). Surchargeables par variables d'env. */
export function models() {
  return {
    stt: new inference.STT({ model: (process.env.VOICE_STT_MODEL ?? 'deepgram/nova-3') as 'deepgram/nova-3', language: (process.env.VOICE_STT_LANGUAGE ?? 'multi') as 'multi' }),
    llm: new inference.LLM({ model: (process.env.VOICE_LLM_MODEL ?? 'google/gemini-3.5-flash') as 'google/gemini-3.5-flash' }),
    tts: new inference.TTS({
      model: (process.env.VOICE_TTS_MODEL ?? 'gradium/default') as 'gradium/default',
      voice: process.env.VOICE_TTS_VOICE ?? '4iKxBtHBRzr1YOph', // Gradium « Lilou », fr-FR
      ...(process.env.VOICE_TTS_LANGUAGE ? { language: process.env.VOICE_TTS_LANGUAGE as 'fr' } : {}),
    }),
  };
}

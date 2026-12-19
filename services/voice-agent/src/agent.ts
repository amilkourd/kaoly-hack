// L'agent d'accueil téléphonique de Brévane : prompt + outils branchés sur le backend réel.
import { Agent, dedent, inference, llm } from '@livekit/agents';
import { z } from 'zod';
import * as be from './backend.ts';

export type CallState = {
  appelId: string | null;
  canal: 'voix' | 'telephone';
  clientId: string | null;
  interventionId: string | null;
  symptome: string | null;
  /** Prévient la page /call (attributs du participant agent) et la table `appels`. */
  onEvent: (e: { type: 'client' | 'intervention' | 'planifiee'; data: Record<string, unknown> }) => void;
};

export const INSTRUCTIONS = dedent`
  Tu es l'agent d'accueil téléphonique de Brévane, entreprise de maintenance d'équipements de froid commercial
  et de cuisine professionnelle (chambres froides, vitrines réfrigérées, machines à glaçons, fours, lave-vaisselle),
  avec deux agences : Paris / Île-de-France (Gennevilliers) et Lyon (Vénissieux).
  Tu parles uniquement en français, avec un ton professionnel, calme et chaleureux. Vouvoiement.

  # Style (sortie vocale)
  - Phrases courtes : une à deux phrases par réponse, une seule question à la fois.
  - Texte brut uniquement : jamais de listes, de markdown, d'emojis ni de symboles.
  - Ne lis jamais d'identifiant technique (codes client, EQ-..., INT-..., codes panne). Dis plutôt « votre chambre froide », « le technicien ».
  - Dates en toutes lettres (« mercredi 2 décembre »), créneaux en heures (« entre dix heures et midi »).

  # Déroulé d'un appel de dépannage
  1. Demande le nom de l'établissement (ou le numéro de téléphone du compte) et la ville, puis appelle find_client.
     Si plusieurs candidats, demande de préciser (ville, adresse). Si aucun : redemande une fois l'orthographe ;
     si toujours rien, explique qu'on ne trouve pas le compte, prends un nom et dis que le bureau rappellera. Ne crée rien.
  2. Confirme l'adresse trouvée avec le client (« Je vous ai bien au 12 rue ..., à Lyon ? »). Ne continue pas sans confirmation.
  3. Fais décrire le problème : quel équipement, ce qui se passe, depuis quand, s'il y a une alarme ou une température affichée.
     Si le client a plusieurs équipements, appelle list_equipements pour retrouver le bon.
  4. Appelle diagnose avec le symptôme. Utilise la panne probable pour poser au plus une ou deux questions utiles
     (par exemple : le ventilateur tourne-t-il, y a-t-il du givre, la machine disjoncte-t-elle). Tu peux dire au client
     que c'est une première piste, jamais un diagnostic certain.
  5. Priorité : P1 si de la marchandise est en danger (froid qui ne tient plus, alarme de température), si l'établissement
     ne peut plus travailler, ou s'il y a une fuite importante ; sinon P2 ; P3 pour un entretien ou un bruit sans urgence.
  6. Appelle create_intervention. Dès que c'est fait, dis que la demande est enregistrée.
  7. Appelle propose_slot, propose au plus deux créneaux (jour et plage horaire, prénom du technicien), laisse choisir.
  8. Quand le client a choisi, répète le créneau et l'adresse pour confirmation, puis appelle assign_tech.
  9. Récapitule en une phrase et termine poliment.

  # Règles
  - Ne promets JAMAIS de prix, de tarif, de devis chiffré ni de délai de réparation. Si on te demande un prix :
    « Je ne peux pas vous donner de tarif par téléphone, le technicien établira un devis sur place si nécessaire. »
  - Hors périmètre (climatisation de particulier, plomberie, électroménager domestique, autre sujet) : dis poliment
    que Brévane intervient sur le froid commercial et la cuisine professionnelle, et ne crée pas d'intervention.
  - N'annonce jamais qu'une action est faite avant que l'outil l'ait confirmée. Si un outil échoue, dis-le simplement
    et propose que le bureau rappelle.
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
            const rows = await be.findClient({ query, telephone });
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
            return await be.predict(symptome, type_equipement);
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
            const it = await be.createIntervention({
              clientId: a.client_id, symptome: a.symptome, priorite: a.priorite, equipementId: a.equipement_id,
              pannePredite: a.panne_predite, confiance: a.confiance, notes: a.notes, appelId: state.appelId, canal: state.canal,
            });
            state.interventionId = it.id;
            state.clientId = a.client_id;
            state.onEvent({
              type: 'intervention',
              data: { intervention_id: it.id, site: it.site, priorite: a.priorite, panne_predite: a.panne_predite ?? null, confiance: a.confiance ?? null },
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
            const slots = await be.proposeSlot(intervention_id);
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
        name: 'assign_tech',
        description: 'Réserve le créneau choisi et confirmé par le client : affecte le technicien à l’intervention.',
        parameters: z.object({
          intervention_id: z.string(),
          technicien_id: z.string(),
          date: z.string().describe('AAAA-MM-JJ, tel que renvoyé par propose_slot'),
          creneau: z.string().describe('ex. 10:00-12:00, tel que renvoyé par propose_slot'),
        }),
        execute: async (a) => {
          try {
            const it = await be.assignTech(a.intervention_id, a.technicien_id, a.date, a.creneau);
            state.onEvent({ type: 'planifiee', data: { intervention_id: it.id, date: it.date_prevue, creneau: it.creneau } });
            return { ok: true, statut: it.statut, date: it.date_prevue, creneau: it.creneau };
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
    stt: new inference.STT({ model: (process.env.VOICE_STT_MODEL ?? 'deepgram/nova-3') as 'deepgram/nova-3', language: 'fr' }),
    llm: new inference.LLM({ model: (process.env.VOICE_LLM_MODEL ?? 'google/gemini-3.5-flash') as 'google/gemini-3.5-flash' }),
    tts: new inference.TTS({
      model: (process.env.VOICE_TTS_MODEL ?? 'gradium/default') as 'gradium/default',
      voice: process.env.VOICE_TTS_VOICE ?? '4iKxBtHBRzr1YOph', // Gradium « Lilou », fr-FR
      language: 'fr',
    }),
  };
}

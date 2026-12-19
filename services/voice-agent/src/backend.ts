// Accès au backend Brévane depuis l'agent vocal : RPC Supabase (clé anon, journalisées dans agent_actions),
// /api/predict (modèle de diagnostic), table `appels` (transcription, clé service_role, côté serveur uniquement).
// Autonome (pas d'import @kaoly/shared) pour que l'image Docker de LiveKit Cloud se construise depuis ce dossier seul.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/** Identifiant écrit dans agent_actions / cree_par. Les essais automatisés utilisent 'Kelvin test' (marqués est_test, exclus du cockpit). */
export const AGENT_ID = 'Kelvin';
export const agentIdForRoom = (room: string) => (/^test[-_]/i.test(room) ? 'Kelvin test' : AGENT_ID);

/** Erreur RPC sans le message brut (en français, interne) : on s'appuie sur le code Postgres. */
export class BackendError extends Error {
  what: string;
  code: string | undefined;
  constructor(what: string, code: string | undefined) {
    super(
      code === 'P0002' ? `${what}: introuvable`
      : code === 'P0001' ? `${what}: aucun créneau libre`
      : code === '22023' ? `${what}: valeur invalide`
      : `${what}: indisponible`,
    );
    this.what = what;
    this.code = code;
  }
}
const fail = (what: string, error: { code?: string; message: string }): never => {
  console.error(`[voice-agent] ${what}`, error.code, error.message);
  throw new BackendError(what, error.code);
};

const env = (k: string) => process.env[k];
const SUPABASE_URL = () => env('SUPABASE_URL') ?? env('NEXT_PUBLIC_SUPABASE_URL');
const ANON_KEY = () =>
  env('SUPABASE_ANON_KEY') ?? env('NEXT_PUBLIC_SUPABASE_ANON_KEY') ?? env('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
const SERVICE_KEY = () => env('SUPABASE_SERVICE_ROLE_KEY') ?? env('SUPABASE_SECRET_KEY');
export const PREDICT_URL = () => env('PREDICT_URL') ?? 'https://kaoly-hack.vercel.app/api/predict';

let anon: SupabaseClient | null = null;
let admin: SupabaseClient | null | undefined;

export function anonDb(): SupabaseClient {
  if (anon) return anon;
  const u = SUPABASE_URL();
  const k = ANON_KEY();
  if (!u || !k) throw new Error('SUPABASE_URL / SUPABASE_ANON_KEY manquants pour l’agent vocal');
  anon = createClient(u, k, { auth: { persistSession: false } });
  return anon;
}

/** Client service_role (écriture de `appels`). null si la clé n'est pas fournie : la transcription est alors sautée. */
export function adminDb(): SupabaseClient | null {
  if (admin !== undefined) return admin;
  const u = SUPABASE_URL();
  const k = SERVICE_KEY();
  admin = u && k ? createClient(u, k, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  if (!admin) console.warn('[voice-agent] SUPABASE_SERVICE_ROLE_KEY absent : transcription non enregistrée dans `appels`');
  return admin;
}

/** Libellés des codes panne (copie de packages/shared/constants.ts, déduits des symptômes, cf. backend). */
export const CODES_PANNE: Record<string, string> = {
  'FROID-01': 'Ne descend plus en température',
  'FROID-02': 'Alarme / température qui monte',
  'FROID-03': 'Givrage de l’évaporateur / ventilateur',
  'FROID-04': 'Ventilateur bruyant',
  'FROID-05': 'Fuite d’eau (froid)',
  'ELEC-01': 'Ne s’allume plus / disjoncte',
  'GLACE-01': 'Machine à glaçons ne produit plus',
  'GLACE-02': 'Glaçons creux / eau au lieu de glace',
  'EAU-01': 'Fuite d’eau',
  'EAU-02': 'Ne vidange plus / lave mal',
  'CHAUD-01': 'Ne chauffe plus',
  'MECA-01': 'Porte / fermeture',
  'MECA-02': 'Bruit / vibrations',
  AUTRE: 'Autre',
};

export async function findClient(agent: string, args: { query?: string | undefined; telephone?: string | undefined; site?: string | undefined }) {
  const { data, error } = await anonDb().rpc('find_client', {
    p_query: args.query ?? null,
    p_telephone: args.telephone ?? null,
    p_site: args.site ?? null,
    p_limit: 3,
    p_agent: agent,
  });
  if (error) fail('find_client', error);
  return (data ?? []) as Array<{
    id: string; site: string; raison_sociale: string; enseigne: string | null; adresse: string | null;
    code_postal: string | null; ville: string | null; nb_equipements: number; score: number; match: string;
  }>;
}

export async function listEquipements(clientId: string) {
  const { data, error } = await anonDb()
    .from('equipements')
    .select('id,type,famille,marque,modele,localisation')
    .eq('client_id', clientId)
    .limit(15);
  if (error) fail('equipements', error);
  return data ?? [];
}

export async function predict(symptom: string, equipmentType?: string) {
  const res = await fetch(PREDICT_URL(), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(equipmentType ? { symptom, equipmentType } : { symptom }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`/api/predict ${res.status}`);
  const j = (await res.json()) as { label: string; confidence: number; top?: Array<{ label: string; confidence?: number; p?: number }> };
  return {
    code: j.label,
    libelle: CODES_PANNE[j.label] ?? j.label,
    confiance: Math.round((j.confidence ?? 0) * 100) / 100,
    autres: (j.top ?? []).slice(1, 3).map((t) => ({ code: t.label, libelle: CODES_PANNE[t.label] ?? t.label })),
  };
}

export async function createIntervention(agent: string, args: {
  clientId: string; symptome: string; equipementId?: string | null | undefined; priorite: 'P1' | 'P2' | 'P3';
  pannePredite?: string | null | undefined; confiance?: number | null | undefined; appelId?: string | null | undefined;
  canal: string; notes?: string | null | undefined;
}) {
  const { data, error } = await anonDb().rpc('create_intervention', {
    p_client_id: args.clientId,
    p_symptome: args.symptome,
    p_equipement_id: args.equipementId ?? null,
    p_priorite: args.priorite,
    p_canal: args.canal,
    p_panne_predite: args.pannePredite ?? null,
    p_confiance: args.confiance ?? null,
    p_cree_par: agent,
    p_appel_id: args.appelId ?? null,
    p_notes: args.notes ?? null,
  });
  if (error) fail('create_intervention', error);
  return data as { id: string; site: string; statut: string; equipement_id: string | null };
}

export async function proposeSlot(agent: string, interventionId: string) {
  const { data, error } = await anonDb().rpc('propose_slot', { p_intervention_id: interventionId, p_limit: 3, p_agent: agent });
  if (error) fail('propose_slot', error);
  return (data ?? []) as Array<{ technicien_id: string; technicien_nom: string; date: string; creneau: string; distance_km: number | null }>;
}

export type Proposition = {
  technicien_id: string; technicien_nom: string; date: string; creneau: string; distance_km: number | null;
  alternatives?: Array<{ technicien_id: string; technicien_nom: string; date: string; creneau: string }>;
};

/**
 * Kelvin ne réserve pas : propose_and_store calcule le meilleur créneau (propose_slot) et le STOCKE sur l'intervention
 * comme proposition. Personne n'est affecté, l'intervention reste 'a_planifier' ; la Console Bureau accepte
 * (accept_proposition). P0001 = aucun créneau libre.
 */
export async function proposeAndStore(agent: string, interventionId: string, dateDebut?: string) {
  const { data, error } = await anonDb().rpc('propose_and_store', {
    p_intervention_id: interventionId, p_agent: agent, ...(dateDebut ? { p_date_debut: dateDebut } : {}),
  });
  if (error) fail('propose_and_store', error);
  return data as Proposition;
}

const STATUT_LIBELLE: Record<string, string> = {
  a_planifier: 'à planifier', planifiee: 'planifiée', en_cours: 'en cours (technicien sur place)',
  en_attente_piece: 'en attente de pièce', client_absent: 'client absent au passage',
};

/** Appel de statut, lecture seule : interventions ouvertes du client (les plus récentes d'abord). */
export async function interventionStatus(clientId: string) {
  const db = anonDb();
  const { data, error } = await db
    .from('interventions')
    .select('id,statut,date_prevue,creneau,symptome,date_demande,technicien_id,proposition,equipement_id')
    .eq('client_id', clientId)
    .in('statut', ['a_planifier', 'planifiee', 'en_cours', 'en_attente_piece'])
    .eq('est_test', false)
    .order('date_prevue', { ascending: true, nullsFirst: false })
    .limit(3);
  if (error) fail('intervention_status', error);
  const rows = data ?? [];
  const techIds = [...new Set(rows.map((r) => r.technicien_id).filter(Boolean))] as string[];
  const techs = techIds.length
    ? ((await db.from('employes').select('id,prenom').in('id', techIds)).data ?? [])
    : [];
  const prenom = new Map(techs.map((t) => [t.id as string, t.prenom as string]));
  return rows.map((r) => {
    const prop = r.proposition as { date?: string; creneau?: string; technicien_nom?: string } | null;
    return {
      statut: STATUT_LIBELLE[r.statut as string] ?? r.statut,
      date_prevue: r.date_prevue,
      creneau: r.creneau,
      technicien_prenom: r.technicien_id ? (prenom.get(r.technicien_id) ?? null) : null,
      symptome: r.symptome,
      proposition_en_attente: !r.technicien_id && prop?.date ? { date: prop.date, creneau: prop.creneau, a_confirmer_par: 'équipe' } : null,
    };
  });
}

/** Cerveau Brévane : mémoire de l'entreprise (textes anonymisés Paris + Lyon). known=false → on ne sait pas. */
export const ASK_URL = () => env('ASK_URL') ?? 'https://kaoly-hack.vercel.app/api/ask';
export async function askMemory(args: { question: string; site?: string | null; clientId?: string | null; equipementId?: string | null }) {
  const call = (role: string) =>
    fetch(ASK_URL(), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        question: args.question, role,
        ...(args.site ? { site: args.site } : {}),
        ...(args.clientId ? { clientId: args.clientId } : {}),
        ...(args.equipementId ? { equipementId: args.equipementId } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    });
  let res = await call('kelvin');
  // la route n'accepte pour l'instant que ceo / bureau_paris / bureau_lyon / technicien : on lit comme le bureau du site
  if (res.status === 400) res = await call(`bureau_${args.site === 'lyon' ? 'lyon' : 'paris'}`);
  if (!res.ok) throw new BackendError('ask_memory', String(res.status));
  const j = (await res.json()) as { known: boolean; answer?: string; sources?: Array<{ type?: string; date?: string; title?: string }> };
  return {
    known: Boolean(j.known),
    answer: j.known ? (j.answer ?? '') : null,
    // seulement de quoi situer la réponse (type, date) : jamais d'identifiant à lire à voix haute
    sources: (j.sources ?? []).slice(0, 3).map((x) => ({ type: x.type, date: x.date })),
  };
}

// ───────── table `appels` (transcription) ─────────
export async function openAppel(agent: string, canal: string, numero: string | null, meta: Record<string, unknown>) {
  const db = adminDb();
  if (!db) return null;
  const row = { canal, numero, meta: { ...meta, agent }, ...(/test/i.test(agent) ? { est_test: true } : {}) };
  const { data, error } = await db.from('appels').insert(row).select('id').single();
  if (error) {
    console.error('[voice-agent] appels insert', error.message);
    return null;
  }
  return data.id as string;
}

export async function updateAppel(id: string | null, patch: Record<string, unknown>) {
  const db = adminDb();
  if (!db || !id) return;
  const { error } = await db.from('appels').update(patch).eq('id', id);
  if (error) console.error('[voice-agent] appels update', error.message);
}

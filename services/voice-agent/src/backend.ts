// Accès au backend Brévane depuis l'agent vocal : RPC Supabase (clé anon, journalisées dans agent_actions),
// /api/predict (modèle de diagnostic), table `appels` (transcription, clé service_role, côté serveur uniquement).
// Autonome (pas d'import @kaoly/shared) pour que l'image Docker de LiveKit Cloud se construise depuis ce dossier seul.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const AGENT_ID = 'agent_vocal';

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

export async function findClient(args: { query?: string | undefined; telephone?: string | undefined; site?: string | undefined }) {
  const { data, error } = await anonDb().rpc('find_client', {
    p_query: args.query ?? null,
    p_telephone: args.telephone ?? null,
    p_site: args.site ?? null,
    p_limit: 3,
    p_agent: AGENT_ID,
  });
  if (error) throw new Error(`find_client: ${error.message}`);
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
  if (error) throw new Error(`equipements: ${error.message}`);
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

export async function createIntervention(args: {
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
    p_cree_par: AGENT_ID,
    p_appel_id: args.appelId ?? null,
    p_notes: args.notes ?? null,
  });
  if (error) throw new Error(`create_intervention: ${error.message}`);
  return data as { id: string; site: string; statut: string; equipement_id: string | null };
}

export async function proposeSlot(interventionId: string) {
  const { data, error } = await anonDb().rpc('propose_slot', { p_intervention_id: interventionId, p_limit: 3, p_agent: AGENT_ID });
  if (error) throw new Error(`propose_slot: ${error.message}`);
  return (data ?? []) as Array<{ technicien_id: string; technicien_nom: string; date: string; creneau: string; distance_km: number | null }>;
}

export async function assignTech(interventionId: string, technicienId: string, date: string, creneau: string) {
  const { data, error } = await anonDb().rpc('assign_tech', {
    p_intervention_id: interventionId, p_technicien_id: technicienId, p_date: date, p_creneau: creneau, p_par: AGENT_ID,
  });
  if (error) throw new Error(`assign_tech: ${error.message}`);
  return data as { id: string; statut: string; date_prevue: string; creneau: string; technicien_id: string };
}

// ───────── table `appels` (transcription) ─────────
export async function openAppel(canal: string, numero: string | null, meta: Record<string, unknown>) {
  const db = adminDb();
  if (!db) return null;
  const { data, error } = await db.from('appels').insert({ canal, numero, meta }).select('id').single();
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

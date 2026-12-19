// Lectures Supabase (clé anon) pour la page caméra. Aucune donnée inventée : tout vient de la base.
import { supabase } from './supabase';

export type Technician = { userId: string; nom: string; site: 'paris' | 'lyon'; technicienId: string };

export type Job = {
  id: string;
  site: string;
  creneau: string | null;
  type: string | null;
  priorite: string | null;
  statut: string;
  symptome: string | null;
  panne_predite: string | null;
  confiance: number | null;
  notes_dispatch: string | null;
  materiel_libre: string | null;
  equipement_id: string | null;
  client_id: string | null;
  intervention_origine: string | null;
  est_test: boolean;
  client: { raison_sociale: string; enseigne: string | null; adresse: string | null; code_postal: string | null; ville: string | null; lat: number | null; lng: number | null } | null;
  equipement: { type: string | null; marque: string | null; modele: string | null; fluide: string | null; localisation: string | null; date_mise_en_service: string | null } | null;
};

export type HistoryItem = { id: string; date: string | null; type: string | null; symptome: string | null; code_panne: string | null; compte_rendu: string | null };
export type Call = { id: string; canal: string; started_at: string; transcript: string | null; resume: string | null; symptome: string | null };
export type Report = { id: string; code_panne: string | null; panne_constatee: string | null; created_at: string };

export type JobContext = {
  history: HistoryItem[];
  originSymptom: string | null;
  call: Call | null;
  report: Report | null;
};

export async function loadDemoToday(): Promise<string> {
  const { data, error } = await supabase.from('app_config').select('value').eq('key', 'demo_today').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('app_config.demo_today is missing');
  return data.value;
}

export async function loadTechnicians(): Promise<Technician[]> {
  const { data, error } = await supabase
    .from('users')
    .select('id, nom, site, technicien_id')
    .eq('role', 'technicien')
    .eq('demo', true)
    .order('site', { ascending: false }); // paris avant lyon
  if (error) throw error;
  return (data ?? [])
    .filter((u) => u.technicien_id && u.site)
    .map((u) => ({ userId: u.id, nom: u.nom.replace(/\s*\(.*\)$/, ''), site: u.site as 'paris' | 'lyon', technicienId: u.technicien_id! }));
}

const JOB_SELECT =
  'id, site, creneau, type, priorite, statut, symptome, panne_predite, confiance, notes_dispatch, materiel_libre, equipement_id, client_id, intervention_origine, est_test, ' +
  'client:clients(raison_sociale, enseigne, adresse, code_postal, ville, lat, lng), equipement:equipements(type, marque, modele, fluide, localisation, date_mise_en_service)';

// Réglage de débogage discret : EXPO_PUBLIC_SHOW_TESTS=1 affiche aussi les interventions de test (est_test).
// Sur le web, `?tests=1` fait la même chose (vérification du parcours sur un job de test, pastille colorée à l'écran).
export const SHOW_TESTS =
  process.env.EXPO_PUBLIC_SHOW_TESTS === '1' || (typeof window !== 'undefined' && typeof window.location?.search === 'string' && /[?&]tests=1\b/.test(window.location.search));

export async function loadJobs(technicienId: string, day: string): Promise<Job[]> {
  let q = supabase
    .from('interventions')
    .select(JOB_SELECT)
    .eq('technicien_id', technicienId)
    .eq('date_prevue', day);
  if (!SHOW_TESTS) q = q.eq('est_test', false);
  const { data, error } = await q.order('creneau', { ascending: true, nullsFirst: false });
  if (error) throw error;
  return (data ?? []) as unknown as Job[];
}

export async function loadJobContext(job: Job): Promise<JobContext> {
  let historyQ = supabase
    .from('interventions')
    .select('id, date_prevue, date_demande, type, symptome, code_panne, compte_rendu')
    .neq('id', job.id)
    .order('date_demande', { ascending: false, nullsFirst: false })
    .limit(5);
  if (job.equipement_id) historyQ = historyQ.eq('equipement_id', job.equipement_id);
  else if (job.client_id) historyQ = historyQ.eq('client_id', job.client_id);
  else historyQ = historyQ.eq('id', '__none__');

  const [hist, origin, call, report] = await Promise.all([
    historyQ,
    job.intervention_origine
      ? supabase.from('interventions').select('symptome').eq('id', job.intervention_origine).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from('appels')
      .select('id, canal, started_at, transcript, resume, symptome')
      .eq('intervention_id', job.id)
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('rapports')
      .select('id, code_panne, panne_constatee, created_at')
      .eq('intervention_id', job.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (hist.error) throw hist.error;
  if (call.error) throw call.error;
  if (report.error) throw report.error;
  return {
    history: (hist.data ?? []).map((h) => ({
      id: h.id,
      date: (h.date_demande ?? h.date_prevue)?.slice(0, 10) ?? null,
      type: h.type,
      symptome: h.symptome,
      code_panne: h.code_panne,
      compte_rendu: h.compte_rendu,
    })),
    originSymptom: (origin.data as { symptome: string | null } | null)?.symptome ?? null,
    call: (call.data as Call | null) ?? null,
    report: (report.data as Report | null) ?? null,
  };
}

export async function countVideos(jobIds: string[]): Promise<number> {
  if (jobIds.length === 0) return 0;
  const { count, error } = await supabase
    .from('medias')
    .select('id', { count: 'exact', head: true })
    .in('intervention_id', jobIds)
    .eq('type', 'video');
  if (error) throw error;
  return count ?? 0;
}

/** Température présente dans le texte du symptôme (« ne descend plus sous 8 °C »). Jamais inventée. */
export function temperatureFromText(text: string | null | undefined): string | null {
  if (!text) return null;
  const m = text.match(/(-|−|moins\s)?\s?(\d{1,2}(?:[.,]\d)?)\s?°\s?c?/i);
  if (!m) return null;
  const neg = m[1] ? '−' : '';
  return `${neg}${m[2].replace('.', ',')}°C`;
}

// Le cas ne fournit pas de table de libellés : ceux-ci sont déduits des symptômes associés à chaque code
// (packages/shared/constants.ts, CODES_PANNE), traduits pour l'interface.
export const FAULT_CODES: { code: string; label: string }[] = [
  { code: 'FROID-01', label: "Won't cool down" },
  { code: 'FROID-02', label: 'Alarm / temp rising' },
  { code: 'FROID-03', label: 'Evaporator icing / fan' },
  { code: 'FROID-04', label: 'Noisy fan' },
  { code: 'FROID-05', label: 'Water leak (cold)' },
  { code: 'ELEC-01', label: 'No power / trips' },
  { code: 'GLACE-01', label: 'Ice machine stopped' },
  { code: 'GLACE-02', label: 'Hollow ice / water' },
  { code: 'EAU-01', label: 'Water leak' },
  { code: 'EAU-02', label: "Won't drain / wash" },
  { code: 'CHAUD-01', label: "Won't heat" },
  { code: 'MECA-01', label: 'Door / closing' },
  { code: 'MECA-02', label: 'Noise / vibration' },
  { code: 'AUTRE', label: 'Other' },
];

export const JOB_TYPE: Record<string, string> = {
  depannage: 'Repair',
  revisite: 'Revisit',
  preventive: 'Preventive',
  controle_etancheite: 'Leak check',
  installation: 'Install',
  visite_devis: 'Quote visit',
};

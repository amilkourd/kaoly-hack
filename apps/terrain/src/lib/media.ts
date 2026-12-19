// Dernière vidéo de chaque intervention (lecture publique du bucket `medias`) : sert de fond à la carte.
import { supabase } from './supabase';
import { publicUrl } from './send';

export async function loadLatestVideos(jobIds: string[]): Promise<Record<string, string>> {
  if (jobIds.length === 0) return {};
  const { data, error } = await supabase
    .from('medias')
    .select('intervention_id, storage_path, created_at')
    .in('intervention_id', jobIds)
    .eq('type', 'video')
    .order('created_at', { ascending: false });
  if (error) throw error;
  const out: Record<string, string> = {};
  for (const m of data ?? []) {
    if (m.intervention_id && m.storage_path && !out[m.intervention_id]) out[m.intervention_id] = publicUrl(m.storage_path);
  }
  return out;
}

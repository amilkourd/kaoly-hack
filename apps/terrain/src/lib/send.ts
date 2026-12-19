// Envoi : vidéo dans Storage `medias` (clé anon, chemin interventions/<id>/<fichier>) avec vraie progression,
// puis RPC add_media, puis RPC write_report (qui ajoute le couple symptôme → vraie panne dans dataset_items).
import { Platform } from 'react-native';
import { File, UploadTask, UploadType } from 'expo-file-system';
import type { Json } from './database.types';
import { supabase, SUPABASE_ANON_KEY, SUPABASE_URL } from './supabase';

// Les messages d'erreur des RPC sont en français : on s'appuie sur le code (P0002 introuvable, 22023 valeur invalide).
function rpcError(step: string, error: { code?: string; message: string }) {
  const why =
    error.code === 'P0002' ? 'job not found' : error.code === '22023' ? 'invalid value' : error.code === '42501' ? 'not allowed' : `error ${error.code ?? 'unknown'}`;
  return new Error(`${step}: ${why}`);
}

export type Clip = { uri: string; durationSec: number | null; source: 'camera' | 'library'; mimeType?: string | null };

function contentTypeFor(clip: Clip): { type: string; ext: string } {
  const lower = clip.uri.toLowerCase();
  if (clip.mimeType?.startsWith('video/')) {
    const ext = clip.mimeType === 'video/quicktime' ? 'mov' : clip.mimeType.split('/')[1];
    return { type: clip.mimeType, ext };
  }
  if (lower.endsWith('.mp4')) return { type: 'video/mp4', ext: 'mp4' };
  if (lower.endsWith('.webm')) return { type: 'video/webm', ext: 'webm' };
  return { type: 'video/quicktime', ext: 'mov' };
}

export async function uploadClip(interventionId: string, clip: Clip, onProgress: (ratio: number) => void): Promise<string> {
  const { type, ext } = contentTypeFor(clip);
  const path = `interventions/${interventionId}/${Date.now()}.${ext}`;

  if (Platform.OS === 'web') {
    // Navigateur : XHR pour avoir la vraie progression d'envoi (même requête que la voie native).
    const blob = await (await fetch(clip.uri)).blob();
    await new Promise<void>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${SUPABASE_URL}/storage/v1/object/medias/${path}`);
      xhr.setRequestHeader('Authorization', `Bearer ${SUPABASE_ANON_KEY}`);
      xhr.setRequestHeader('apikey', SUPABASE_ANON_KEY);
      xhr.setRequestHeader('Content-Type', type);
      xhr.setRequestHeader('x-upsert', 'false');
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
      xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Video upload failed (HTTP ${xhr.status})`)));
      xhr.onerror = () => reject(new Error('Video upload failed (network)'));
      xhr.send(blob);
    });
    onProgress(1);
    return path;
  }

  const task = new UploadTask(new File(clip.uri), `${SUPABASE_URL}/storage/v1/object/medias/${path}`, {
    httpMethod: 'POST',
    uploadType: UploadType.BINARY_CONTENT,
    headers: {
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': type,
      'x-upsert': 'false',
    },
    onProgress: ({ bytesSent, totalBytes }) => {
      if (totalBytes > 0) onProgress(bytesSent / totalBytes);
    },
  });
  try {
    const res = await task.uploadAsync();
    if (res.status < 200 || res.status >= 300) {
      console.warn('storage upload', res.status, res.body);
      throw new Error(`Video upload failed (HTTP ${res.status})`);
    }
  } finally {
    task.release();
  }
  onProgress(1);
  return path;
}

export async function addMedia(interventionId: string, path: string, clip: Clip, contexte: Json) {
  const { data, error } = await supabase.rpc('add_media', {
    p_intervention_id: interventionId,
    p_type: 'video',
    p_storage_path: path,
    p_duree_sec: clip.durationSec ?? undefined,
    p_contexte: contexte,
    p_created_by: 'terrain',
  });
  if (error) {
    console.warn('add_media', error);
    throw rpcError('Attaching the video', error);
  }
  return data;
}

export async function writeReport(args: {
  interventionId: string;
  panneConstatee: string;
  codePanne: string;
  technicienId: string;
  dicte: boolean;
}) {
  const { data, error } = await supabase.rpc('write_report', {
    p_intervention_id: args.interventionId,
    p_panne_constatee: args.panneConstatee,
    p_code_panne: args.codePanne,
    p_resultat: 'resolu',
    p_texte: args.panneConstatee,
    p_technicien_id: args.technicienId,
    p_dicte: args.dicte,
  });
  if (error) {
    console.warn('write_report', error);
    throw rpcError('Writing the report', error);
  }
  return data;
}

export function publicUrl(path: string) {
  return supabase.storage.from('medias').getPublicUrl(path).data.publicUrl;
}

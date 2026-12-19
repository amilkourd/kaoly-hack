// « Y aller » : ouvre l'itinéraire vers le client dans l'app de cartes du téléphone.
// La destination vient de la base : les coordonnées du client quand elles existent, sinon son adresse.
import { Linking, Platform } from 'react-native';
import type { Job } from './data';

/** L'adresse du client telle qu'en base (rue, code postal, ville), ou rien. */
export function jobAddress(job: Job | null | undefined): string | null {
  const c = job?.client;
  if (!c) return null;
  const town = [c.code_postal, c.ville].filter(Boolean).join(' ');
  const parts = [c.adresse?.trim(), town.trim()].filter(Boolean);
  return parts.length ? parts.join(', ') : null;
}

/** Où aller : « lat,lng » si le client est géolocalisé en base, sinon son adresse. Rien si on n'a ni l'un ni l'autre. */
export function jobDestination(job: Job | null | undefined): string | null {
  const c = job?.client;
  if (c && typeof c.lat === 'number' && typeof c.lng === 'number') return `${c.lat},${c.lng}`;
  return jobAddress(job);
}

function onApplePhone() {
  if (Platform.OS === 'ios') return true;
  return Platform.OS === 'web' && typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent);
}

export function directionsUrl(destination: string): string {
  const to = encodeURIComponent(destination);
  return onApplePhone() ? `https://maps.apple.com/?daddr=${to}&dirflg=d` : `https://www.google.com/maps/dir/?api=1&destination=${to}&travelmode=driving`;
}

/** Ouvre l'itinéraire. `false` si le téléphone n'a rien pu ouvrir. */
export async function openDirections(destination: string): Promise<boolean> {
  try {
    await Linking.openURL(directionsUrl(destination));
    return true;
  } catch {
    return false;
  }
}

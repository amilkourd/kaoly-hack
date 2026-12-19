// « Dernière intervention sur la machine » : la réponse du Cerveau Brévane (GET /api/ask/context), lue telle quelle.
// Rien n'est inventé : pas de réponse ou réponse vide → rien à l'écran.
import { Platform } from 'react-native';

// Sur le web l'app est servie par le même site (adresse relative) ; en natif il faut l'adresse du site déployé.
const BASE = Platform.OS === 'web' ? '' : (process.env.EXPO_PUBLIC_API_URL ?? 'https://kaoly-hack.vercel.app');

export type BrainVisit = { date: string | null; codePanne: string | null; summary: string | null };

export async function loadLastVisit(interventionId: string): Promise<BrainVisit | null> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 8000);
  try {
    const res = await fetch(`${BASE}/api/ask/context?interventionId=${encodeURIComponent(interventionId)}`, { signal: stop.signal });
    if (!res.ok) return null;
    const body = (await res.json()) as { lastIntervention?: { date?: string | null; codePanne?: string | null; summary?: string | null } | null };
    const last = body?.lastIntervention;
    if (!last) return null;
    return { date: last.date ?? null, codePanne: last.codePanne ?? null, summary: last.summary ?? null };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// Client Supabase partagé (web, services, scripts). Lecture démo avec la clé anon ; écritures via RPC.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

export type Supabase = SupabaseClient<Database>;

const env = (k: string): string | undefined =>
  typeof process !== 'undefined' ? process.env?.[k] : undefined;

let browserClient: Supabase | null = null;

/** Client public (navigateur ou serveur) : clé anon, RLS lecture démo, écritures par RPC. */
export function getSupabase(url?: string, anonKey?: string): Supabase {
  if (browserClient && !url) return browserClient;
  const u = url ?? env('NEXT_PUBLIC_SUPABASE_URL') ?? env('SUPABASE_URL');
  const k = anonKey ?? env('NEXT_PUBLIC_SUPABASE_ANON_KEY') ?? env('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY') ?? env('SUPABASE_ANON_KEY');
  if (!u || !k) throw new Error('NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY manquants');
  const c = createClient<Database>(u, k, { auth: { persistSession: false } });
  if (!url) browserClient = c;
  return c;
}

/** Client serveur uniquement (routes API, services voix/WhatsApp, scripts) : contourne la RLS. Jamais côté navigateur. */
export function getServiceSupabase(): Supabase {
  if (typeof window !== 'undefined') throw new Error('getServiceSupabase() est réservé au serveur');
  const u = env('NEXT_PUBLIC_SUPABASE_URL') ?? env('SUPABASE_URL');
  const k = env('SUPABASE_SERVICE_ROLE_KEY') ?? env('SUPABASE_SECRET_KEY');
  if (!u || !k) throw new Error('SUPABASE_SERVICE_ROLE_KEY manquant');
  return createClient<Database>(u, k, { auth: { persistSession: false, autoRefreshToken: false } });
}

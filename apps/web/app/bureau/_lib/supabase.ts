import { getSupabase, type Supabase } from "@kaoly/shared";

let client: Supabase | null = null;

/**
 * Browser client (anon key, public reads, writes through RPCs only).
 * NEXT_PUBLIC_* must be referenced literally so Next.js inlines them in the client bundle.
 */
export function db(): Supabase {
  if (client) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase is not configured (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY missing)");
  client = getSupabase(url, key);
  return client;
}

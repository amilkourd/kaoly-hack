// Connexion Postgres directe (pooler de session Supabase) — lit .env.local, aucun secret dans le repo.
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';

export function loadEnv() {
  const root = path.resolve(import.meta.dirname, '../..');
  const p = path.join(root, '.env.local');
  if (fs.existsSync(p)) {
    for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, '');
    }
  }
}

export async function connect() {
  loadEnv();
  const ref = process.env.SUPABASE_PROJECT_REF;
  if (ref !== 'pqyybhhtsnodylnabfqv') throw new Error('Mauvais projet Supabase : ' + ref);
  const hosts = process.env.SUPABASE_DB_HOST
    ? [process.env.SUPABASE_DB_HOST]
    : ['aws-0-eu-west-3.pooler.supabase.com', 'aws-1-eu-west-3.pooler.supabase.com'];
  let lastErr;
  for (const host of hosts) {
    const client = new pg.Client({
      host, port: 5432, database: 'postgres',
      user: `postgres.${ref}`, password: process.env.SUPABASE_DB_PASSWORD,
      ssl: { rejectUnauthorized: false },
    });
    try { await client.connect(); await client.query("set timezone='Europe/Paris'"); await client.query('set statement_timeout = 0'); return client; }
    catch (e) { lastErr = e; }
  }
  throw lastErr;
}

// Applique un ou plusieurs fichiers SQL : node supabase/seed/migrate.mjs supabase/migrations/xxx.sql
import fs from 'node:fs';
import { connect } from './db.mjs';
const db = await connect();
for (const f of process.argv.slice(2)) {
  await db.query(fs.readFileSync(f, 'utf8'));
  console.log('ok', f);
}
await db.end();

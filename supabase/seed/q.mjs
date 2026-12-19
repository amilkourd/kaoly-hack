// Petite requête SQL ad hoc : node supabase/seed/q.mjs "select 1"
import { connect } from './db.mjs';
const db = await connect();
const r = await db.query(process.argv[2]);
console.table((Array.isArray(r) ? r.at(-1) : r).rows);
await db.end();

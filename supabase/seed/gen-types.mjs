// Génère packages/shared/database.types.ts depuis le schéma en ligne (format compatible supabase-js).
// Usage : node supabase/seed/gen-types.mjs
import fs from 'node:fs';
import path from 'node:path';
import { connect } from './db.mjs';

const OUT = path.resolve(import.meta.dirname, '../../packages/shared/database.types.ts');
const db = await connect();

const tsType = (t) => {
  if (/^(integer|bigint|smallint|numeric|real|double precision)$/.test(t)) return 'number';
  if (t === 'boolean') return 'boolean';
  if (t === 'jsonb' || t === 'json') return 'Json';
  if (t.endsWith('[]')) return `${tsType(t.slice(0, -2))}[]`;
  return 'string'; // text, uuid, date, timestamptz…
};

const { rows: cols } = await db.query(`
  select c.table_name, c.column_name, format_type(a.atttypid, a.atttypmod) as type, c.is_nullable = 'YES' as nullable,
         c.column_default is not null as has_default, t.table_type
  from information_schema.columns c
  join information_schema.tables t on t.table_schema = c.table_schema and t.table_name = c.table_name
  join pg_attribute a on a.attrelid = (quote_ident(c.table_schema) || '.' || quote_ident(c.table_name))::regclass and a.attname = c.column_name
  where c.table_schema = 'public'
  order by c.table_name, c.ordinal_position`);

const { rows: fns } = await db.query(`
  select p.proname, p.proretset, format_type(p.prorettype, null) as rettype,
         coalesce(p.proargnames, '{}') as argnames, coalesce(p.proargmodes::text[], '{}') as argmodes,
         coalesce(p.proallargtypes, p.proargtypes::oid[]) as argtypes, p.pronargdefaults, p.pronargs
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prokind = 'f'
    and p.proname in ('find_client','create_intervention','propose_slot','assign_tech','log_validation','write_report','add_media','demo_today','distance_km','anonymize_text','propose_and_store','accept_proposition','tarif','match_brain_chunks','context_for')
  order by p.proname`);
const typeName = async (oid) => (await db.query('select format_type($1::oid, null) t', [oid])).rows[0].t;

const tables = {}; const views = {};
for (const c of cols) {
  const bucket = c.table_type === 'VIEW' ? views : tables;
  (bucket[c.table_name] ??= []).push(c);
}

const rowLines = (cs, ind) => cs.map((c) => `${ind}${c.column_name}: ${tsType(c.type)}${c.nullable ? ' | null' : ''}`).join('\n');
const insLines = (cs, ind, allOpt) => cs.map((c) =>
  `${ind}${c.column_name}${allOpt || c.nullable || c.has_default ? '?' : ''}: ${tsType(c.type)}${c.nullable ? ' | null' : ''}`).join('\n');

let out = `// GÉNÉRÉ par supabase/seed/gen-types.mjs — ne pas éditer à la main.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
`;
for (const [t, cs] of Object.entries(tables)) {
  out += `      ${t}: {\n        Row: {\n${rowLines(cs, '          ')}\n        }\n        Insert: {\n${insLines(cs, '          ', false)}\n        }\n        Update: {\n${insLines(cs, '          ', true)}\n        }\n        Relationships: []\n      }\n`;
}
out += `    }\n    Views: {\n`;
for (const [t, cs] of Object.entries(views)) {
  out += `      ${t}: {\n        Row: {\n${cs.map((c) => `          ${c.column_name}: ${tsType(c.type)} | null`).join('\n')}\n        }\n        Relationships: []\n      }\n`;
}
out += `    }\n    Functions: {\n`;
for (const f of fns) {
  const args = []; const outs = [];
  const nIn = f.pronargs;
  let inIdx = 0;
  for (let i = 0; i < f.argtypes.length; i++) {
    const mode = f.argmodes[i] ?? 'i';
    const tn = tsType(await typeName(f.argtypes[i]));
    if (mode === 'i' || mode === 'b') {
      const optional = inIdx >= nIn - f.pronargdefaults;
      args.push(`          ${f.argnames[i]}${optional ? '?' : ''}: ${tn}${optional ? ' | null' : ''}`);
      inIdx++;
    } else if (mode === 't' || mode === 'o') outs.push(`            ${f.argnames[i]}: ${tn} | null`);
  }
  let ret;
  if (outs.length) ret = `{\n${outs.join('\n')}\n          }[]`;
  else if (tables[f.rettype.replace(/^public\./, '')]) ret = `Database['public']['Tables']['${f.rettype.replace(/^public\./, '')}']['Row']`;
  else ret = tsType(f.rettype) + (f.proretset ? '[]' : '');
  out += `      ${f.proname}: {\n        Args: ${args.length ? `{\n${args.join('\n')}\n        }` : 'Record<PropertyKey, never>'}\n        Returns: ${ret}\n      }\n`;
}
out += `    }\n    Enums: {}\n    CompositeTypes: {}\n  }\n}\n
type PublicSchema = Database['public'];
export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row'];
export type TablesInsert<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Update'];
export type Views<T extends keyof PublicSchema['Views']> = PublicSchema['Views'][T]['Row'];
export type FunctionArgs<T extends keyof PublicSchema['Functions']> = PublicSchema['Functions'][T]['Args'];
export type FunctionReturns<T extends keyof PublicSchema['Functions']> = PublicSchema['Functions'][T]['Returns'];
`;
fs.writeFileSync(OUT, out);
console.log('écrit', OUT, Object.keys(tables).length, 'tables,', Object.keys(views).length, 'vues,', fns.length, 'fonctions');
await db.end();

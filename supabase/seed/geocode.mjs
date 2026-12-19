// Géocode les adresses clients via la Base Adresse Nationale (api-adresse.data.gouv.fr, CSV en masse, sans clé).
// Une fois, après l'import. Les techniciens partent de leur agence (pas d'adresse personnelle dans les données).
import { parse } from 'csv-parse/sync';
import { connect } from './db.mjs';

const db = await connect();
const { rows } = await db.query(`select id, coalesce(adresse,'') adresse, coalesce(code_postal,'') cp, coalesce(ville,'') ville from public.clients where lat is null`);
console.log('à géocoder', rows.length);
const esc = (s) => `"${String(s).replace(/"/g, '""')}"`;
const csv = 'id,adresse,cp,ville\n' + rows.map((r) => [r.id, r.adresse, r.cp, r.ville].map(esc).join(',')).join('\n');
const fd = new FormData();
fd.append('data', new Blob([csv], { type: 'text/csv' }), 'clients.csv');
fd.append('columns', 'adresse');
fd.append('columns', 'ville');
fd.append('postcode', 'cp');
const res = await fetch('https://api-adresse.data.gouv.fr/search/csv/', { method: 'POST', body: fd });
if (!res.ok) throw new Error('BAN ' + res.status + ' ' + (await res.text()).slice(0, 200));
const out = parse(await res.text(), { columns: true });
const ok = out.filter((r) => r.latitude && r.longitude);
console.log('géocodés', ok.length, '/', out.length);
await db.query(
  `update public.clients c set lat = u.lat, lng = u.lng, geocode_score = u.score
   from unnest($1::text[], $2::float8[], $3::float8[], $4::float8[]) as u(id, lat, lng, score) where c.id = u.id`,
  [ok.map((r) => r.id), ok.map((r) => +r.latitude), ok.map((r) => +r.longitude), ok.map((r) => +r.result_score || null)],
);
// garde-fou : un point hors de la zone de l'agence est un faux positif du géocodeur → nul
await db.query(`update public.clients set lat = null, lng = null, geocode_score = null where lat is not null and not (
  (site = 'lyon' and lat between 45.3 and 46.2 and lng between 4.4 and 5.4) or
  (site = 'paris' and lat between 48.4 and 49.3 and lng between 1.6 and 3.2))`);
const { rows: s } = await db.query(`select site, count(*) n, count(lat) geo, round(avg(geocode_score)::numeric,2) score_moyen from public.clients group by site`);
console.table(s);
await db.end();

-- v2 : contrats, catalogue pièces + stock, pièces utilisées, historique d'appels Aircall.
create table if not exists public.contrats (
  id text primary key,                 -- CT-IDF-… / CT-LY-…
  site text not null references public.sites(id),
  source_site text not null,
  client_id text references public.clients(id),
  formule text,                        -- Essentiel / Confort / Premium
  date_debut date,
  date_fin date,
  reconduction text,                   -- expresse / tacite
  prix_annuel_ht numeric,
  nb_equipements int,
  statut text,                         -- actif / échu non renouvelé / résilié
  dernier_renouvellement date
);
create index if not exists contrats_client_idx on public.contrats(client_id);

create table if not exists public.pieces (
  ref text primary key,
  libelle text,
  famille text,
  marque text,
  prix_achat_ht numeric,
  prix_vente_ht numeric,
  stock_gennevilliers int,
  stock_venissieux int,
  seuil_reappro int
);

create table if not exists public.pieces_utilisees (
  id bigint generated always as identity primary key,
  intervention_id text not null,       -- pas de FK : la ligne vient du fichier, l'intervention peut être absente
  ref_piece text,
  quantite numeric,
  origine text                         -- magasin / vehicule
);
create index if not exists pieces_utilisees_int_idx on public.pieces_utilisees(intervention_id);

create table if not exists public.appels_aircall (
  id bigint generated always as identity primary key,
  site text,                           -- paris / lyon / null (standard, compta, commercial)
  date_heure timestamptz not null,
  file text,                           -- SAV IDF / SAV Lyon / Standard / Comptabilité / Commercial
  numero text,
  telephone_norm text,
  client_id text references public.clients(id),
  attente_s int,
  decroche boolean,
  duree_s int,
  agent_id text,
  motif text,
  note text
);
create index if not exists appels_aircall_date_idx on public.appels_aircall(date_heure);
create index if not exists appels_aircall_client_idx on public.appels_aircall(client_id);

do $$
declare t text;
begin
  foreach t in array array['contrats','pieces','pieces_utilisees','appels_aircall'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists demo_read on public.%I', t);
    execute format('create policy demo_read on public.%I for select to anon, authenticated using (true)', t);
  end loop;
end $$;

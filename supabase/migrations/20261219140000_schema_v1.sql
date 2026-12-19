-- Brévane 2.0 — schéma v1 (agent backend, 19/12/2026)
-- Base unique Paris + Lyon. Chaque ligne importée garde source_site + source_id.
-- Les identifiants métier d'origine (CLI-…, 411LY…, EQ-…, Exxx, INT-IDF-…, LYyy-…, PLAN-…, FA…, LY-F…)
-- sont conservés comme clé primaire : ils ne se chevauchent pas entre sites.

create extension if not exists pg_trgm;
create extension if not exists unaccent;

-- ───────────────────────── référentiels ─────────────────────────
create table if not exists public.sites (
  id text primary key check (id in ('paris','lyon')),
  nom text not null,
  agence text not null,              -- Gennevilliers / Vénissieux
  adresse text,
  lat double precision,
  lng double precision
);

create table if not exists public.roles (
  id text primary key,               -- ceo, bureau_paris, bureau_lyon, technicien
  libelle text not null,
  description text
);

create table if not exists public.app_config (
  key text primary key,
  value text not null
);

-- ───────────────────────── données du cas ─────────────────────────
create table if not exists public.clients (
  id text primary key,
  site text not null references public.sites(id),
  source_site text not null,
  source_id text,
  raison_sociale text not null,
  enseigne text,
  segment text,
  adresse text,
  code_postal text,
  ville text,
  siret text,
  contact text,
  telephone text,
  telephone_norm text,               -- chiffres seuls, format national 0XXXXXXXXX
  email text,
  commercial_ref text,               -- Exxx (Paris) ou initiales (Lyon)
  date_creation date,
  actif boolean not null default true,
  encours_autorise numeric,
  lat double precision,
  lng double precision,
  geocode_score double precision,
  created_at timestamptz not null default now()
);
create index if not exists clients_site_idx on public.clients(site);
create index if not exists clients_siret_idx on public.clients(siret);
create index if not exists clients_tel_idx on public.clients(telephone_norm);
create index if not exists clients_nom_trgm on public.clients using gin (lower(raison_sociale) gin_trgm_ops);

create table if not exists public.employes (
  id text primary key,               -- matricule Exxx
  site text not null references public.sites(id),
  prenom text,
  nom text,
  initiales text,
  poste text,
  service text,
  manager_id text,
  date_entree date,
  date_sortie date,
  contrat text,
  temps_travail_pct int,
  niveau_technique text,
  cout_annuel_tranche text,
  cout_annuel_estime numeric,        -- milieu de la tranche, en €
  email text,
  est_technicien boolean not null default false,
  specialite text,                   -- froid / cuisine / installation (techniciens)
  lat double precision,              -- position de départ = agence
  lng double precision
);

create or replace view public.techniciens as
  select * from public.employes where est_technicien;

create table if not exists public.planning (
  date date not null,
  technicien_id text not null references public.employes(id),
  statut text not null,              -- travail / conge / maladie / formation
  astreinte boolean not null default false,
  primary key (date, technicien_id)
);

create table if not exists public.equipements (
  id text primary key,               -- EQ-xxxxxx
  client_id text not null references public.clients(id),
  site text not null references public.sites(id),
  type text,
  famille text,                      -- froid / cuisine
  marque text,
  modele text,
  numero_serie text,
  date_mise_en_service date,
  vendu_par_brevane boolean,
  fluide text,
  charge_kg numeric,
  contrat_id text,
  dernier_controle_etancheite date,
  localisation text
);
create index if not exists equipements_client_idx on public.equipements(client_id);

create sequence if not exists public.intervention_seq start 1;

create table if not exists public.interventions (
  id text primary key,
  site text not null references public.sites(id),
  source_site text not null,          -- paris / lyon / planning / app
  source_id text,
  source_file text,
  client_id text references public.clients(id),
  equipement_id text references public.equipements(id),
  materiel_libre text,                -- Lyon : matériel en texte libre
  type text,                          -- depannage / revisite / preventive / controle_etancheite / installation / visite_devis
  priorite text,
  canal text,                         -- telephone / email / whatsapp / interne / commercial / portail / voix
  symptome text,                      -- symptôme déclaré par le client
  technicien_id text references public.employes(id),
  tech_initiales text,                -- Lyon brut (initiales non uniques)
  date_demande timestamptz,
  date_prevue date,
  creneau text,                       -- 08:00-10:00 …
  debut timestamptz,
  trajet_min int,
  duree_min int,                      -- durée sur site
  statut text not null,               -- a_planifier / planifiee / en_cours / en_attente_piece / terminee / client_absent / annulee
  resultat text,                      -- resolu / piece_a_commander / non_resolu / devis_a_faire
  code_panne text,                    -- vraie panne (Paris historique, ou rapport technicien)
  compte_rendu text,
  rapport text,                       -- app / papier
  contrat_id text,
  intervention_origine text,
  nb_equipements int,
  piece_attendue text,
  notes_dispatch text,
  saisi_le date,                      -- Lyon : date de ressaisie du bon papier
  panne_predite text,                 -- prédiction du modèle de diagnostic
  confiance numeric,                  -- 0..1
  cree_par text not null default 'import', -- import / agent_vocal / whatsapp / bureau / terrain
  validee_at timestamptz,
  validee_par text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists interventions_site_idx on public.interventions(site);
create index if not exists interventions_client_idx on public.interventions(client_id);
create index if not exists interventions_tech_idx on public.interventions(technicien_id, date_prevue);
create index if not exists interventions_statut_idx on public.interventions(statut);
create index if not exists interventions_created_idx on public.interventions(created_at desc);
create index if not exists interventions_debut_idx on public.interventions(debut);

create table if not exists public.factures (
  id text primary key,
  site text not null references public.sites(id),
  source_site text not null,
  source_id text,
  client_id text references public.clients(id),
  client_libelle text,
  nature text,                        -- intervention / contrat / acompte / installation / vente_materiel / reparation
  intervention_id text,               -- pas de FK : certaines références ne sont pas dans l'historique
  contrat_id text,
  montant_ht numeric not null,
  tva numeric,
  montant_ttc numeric,
  date_facture date,
  date_echeance date,
  date_reglement date,
  nb_relances int,
  created_at timestamptz not null default now()
);
create index if not exists factures_site_idx on public.factures(site);
create index if not exists factures_intervention_idx on public.factures(intervention_id);
create index if not exists factures_client_idx on public.factures(client_id);

-- ───────────────────────── runtime (agents, terrain, IA) ─────────────────────────
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique,           -- nul pour les comptes démo (pas de mur de connexion)
  nom text not null,
  role text not null references public.roles(id),
  site text references public.sites(id),
  technicien_id text references public.employes(id),
  demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.appels (
  id uuid primary key default gen_random_uuid(),
  canal text not null default 'voix', -- voix / telephone / whatsapp
  client_id text references public.clients(id),
  numero text,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duree_sec int,
  transcript text,
  resume text,
  symptome text,
  intervention_id text references public.interventions(id),
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  canal text not null default 'whatsapp',
  direction text not null check (direction in ('entrant','sortant')),
  client_id text references public.clients(id),
  numero text,
  texte text,
  media_url text,
  intervention_id text references public.interventions(id),
  appel_id uuid references public.appels(id),
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.medias (
  id uuid primary key default gen_random_uuid(),
  intervention_id text references public.interventions(id),
  type text not null check (type in ('video','photo','audio')),
  storage_bucket text not null default 'medias',
  storage_path text not null,
  duree_sec numeric,
  contexte jsonb not null default '{}'::jsonb,  -- historique machine, météo, heure… joints par l'app
  created_by text,
  created_at timestamptz not null default now()
);

create table if not exists public.rapports (
  id uuid primary key default gen_random_uuid(),
  intervention_id text not null references public.interventions(id),
  technicien_id text references public.employes(id),
  panne_constatee text,
  code_panne text,
  resultat text,
  pieces jsonb not null default '[]'::jsonb,
  texte text,
  dicte boolean not null default false,
  duree_min int,
  created_at timestamptz not null default now()
);

create table if not exists public.validations (
  id uuid primary key default gen_random_uuid(),
  objet_type text not null,           -- intervention / devis / facture / contrat / rapport
  objet_id text not null,
  decision text not null check (decision in ('valide','modifie','rejete')),
  duree_sec numeric,                  -- temps passé par l'humain
  user_id uuid references public.users(id),
  role text,
  site text,
  avant jsonb,
  apres jsonb,
  commentaire text,
  prediction_modele jsonb,            -- ce que le modèle de validation (ombre) aurait décidé
  created_at timestamptz not null default now()
);
create index if not exists validations_objet_idx on public.validations(objet_type, objet_id);

create table if not exists public.agent_actions (
  id uuid primary key default gen_random_uuid(),
  agent text not null,                -- agent_vocal / whatsapp / bureau / terrain / systeme
  action text not null,               -- find_client / create_intervention / propose_slot / …
  objet_type text,
  objet_id text,
  input jsonb,
  output jsonb,
  ok boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists agent_actions_created_idx on public.agent_actions(created_at desc);

create table if not exists public.dataset_items (
  id uuid primary key default gen_random_uuid(),
  dataset text not null default 'diagnostic',  -- diagnostic / validation
  source_type text not null,          -- historique / intervention / appel / rapport / validation
  source_id text,
  site text,
  entree text,                        -- symptôme (anonymisé)
  label text,                         -- vraie panne (code)
  texte_anonymise text,
  features jsonb not null default '{}'::jsonb,
  split text not null default 'train' check (split in ('train','test','eval')),
  created_at timestamptz not null default now()
);
create index if not exists dataset_items_dataset_idx on public.dataset_items(dataset, created_at desc);

create table if not exists public.model_runs (
  id uuid primary key default gen_random_uuid(),
  model text not null,                -- diagnostic / validation
  version text,
  params jsonb not null default '{}'::jsonb,
  metrics jsonb not null default '{}'::jsonb,
  n_train int,
  n_test int,
  accuracy numeric,
  weights_path text,
  created_at timestamptz not null default now()
);

-- updated_at
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists interventions_touch on public.interventions;
create trigger interventions_touch before update on public.interventions
  for each row execute function public.touch_updated_at();

-- ───────────────────────── référentiel initial ─────────────────────────
insert into public.sites (id, nom, agence, adresse, lat, lng) values
  ('paris', 'Paris / Île-de-France', 'Gennevilliers', 'Gennevilliers (92)', 48.9333, 2.3000),
  ('lyon',  'Lyon',                  'Vénissieux',    'Vénissieux (69)',    45.6975, 4.8867)
on conflict (id) do nothing;

insert into public.roles (id, libelle, description) values
  ('ceo', 'CEO', 'Tout : cockpit, labo IA, admin'),
  ('bureau_paris', 'Bureau Paris', 'Écrit sur Paris, lit Lyon'),
  ('bureau_lyon', 'Bureau Lyon', 'Écrit sur Lyon, lit Paris'),
  ('technicien', 'Technicien', 'Ses interventions du jour')
on conflict (id) do nothing;

-- Le monde du cas s'arrête au 05/12/2026 (planning actif 01→05/12). « Aujourd'hui » pour la démo :
insert into public.app_config (key, value) values ('demo_today', '2026-12-02')
on conflict (key) do nothing;

-- Devis (commerce/devis.csv) + décision de validation du bureau via log_validation(objet_type = 'devis').
create table if not exists public.devis (
  id text primary key,                 -- DIDF-… / DLY-…
  site text not null references public.sites(id),
  source_site text not null,
  client_id text references public.clients(id),
  client_ref text,                     -- brut (prospect éventuellement absent du CRM)
  date_demande date,
  date_envoi date,
  date_reponse date,
  origine text,                        -- entrant / commercial / prospection / intervention
  objet text,
  montant_ht numeric,
  statut text,                         -- accepte / refuse / sans_reponse / en_attente / a_envoyer / annule
  redige_par text,
  intervention_liee text,
  valide_at timestamptz,
  valide_par text,
  est_test boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists devis_site_statut_idx on public.devis(site, statut);
create index if not exists devis_client_idx on public.devis(client_id);
alter table public.devis enable row level security;
drop policy if exists demo_read on public.devis;
create policy demo_read on public.devis for select to anon, authenticated using (true);
do $$ begin
  alter publication supabase_realtime add table public.devis;
exception when duplicate_object then null; end $$;

create or replace function public.log_validation(
  p_objet_type text, p_objet_id text, p_decision text, p_duree_sec numeric default null,
  p_role text default null, p_user_id uuid default null, p_avant jsonb default null, p_apres jsonb default null,
  p_commentaire text default null, p_prediction_modele jsonb default null)
returns public.validations
language plpgsql security definer set search_path = public as $$
declare
  v_row public.validations;
  v_site text;
begin
  if p_objet_type = 'intervention' then
    select site into v_site from public.interventions where id = p_objet_id;
    if not found then raise exception 'Unknown intervention: %', p_objet_id using errcode = 'P0002'; end if;
    if p_decision in ('valide', 'modifie') then
      update public.interventions
         set validee_at = now(), validee_par = coalesce(p_role, 'bureau'),
             priorite = coalesce(p_apres ->> 'priorite', priorite),
             panne_predite = coalesce(p_apres ->> 'panne_predite', panne_predite)
       where id = p_objet_id;
    elsif p_decision = 'rejete' then
      update public.interventions set statut = 'annulee', validee_at = now(), validee_par = coalesce(p_role, 'bureau')
       where id = p_objet_id;
    end if;
  end if;

  if p_objet_type = 'devis' then
    select site into v_site from public.devis where id = p_objet_id;
    if not found then raise exception 'Unknown quote: %', p_objet_id using errcode = 'P0002'; end if;
    if p_decision in ('valide', 'modifie') then
      -- le bureau valide (ou corrige) le devis rédigé → il part chez le client
      update public.devis
         set montant_ht = coalesce((p_apres ->> 'montant_ht')::numeric, montant_ht),
             statut = case when statut = 'a_envoyer' then 'en_attente' else statut end,
             date_envoi = coalesce(date_envoi, (now() at time zone 'Europe/Paris')::date),
             valide_at = now(), valide_par = coalesce(p_role, 'bureau')
       where id = p_objet_id;
    elsif p_decision = 'rejete' then
      update public.devis set statut = 'annule', valide_at = now(), valide_par = coalesce(p_role, 'bureau') where id = p_objet_id;
    end if;
  end if;

  insert into public.validations (objet_type, objet_id, decision, duree_sec, user_id, role, site, avant, apres,
    commentaire, prediction_modele)
  values (p_objet_type, p_objet_id, p_decision, p_duree_sec, p_user_id, p_role, v_site, p_avant, p_apres,
    p_commentaire, p_prediction_modele)
  returning * into v_row;

  perform public.log_action(coalesce(p_role, 'bureau'), 'log_validation', p_objet_type, p_objet_id,
    jsonb_build_object('decision', p_decision, 'duree_sec', p_duree_sec), to_jsonb(v_row));
  return v_row;
end $$;

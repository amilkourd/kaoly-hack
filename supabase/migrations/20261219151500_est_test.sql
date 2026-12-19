-- Garde-fou démo : les lignes de test créées par les agents de build sont marquées est_test,
-- exclues des vues cockpit, et purgeables par purge_tests() (service_role uniquement).
--
-- CONVENTION (agents) : une ligne est un test si
--   * cree_par / p_cree_par / p_agent / p_created_by / p_role contient « test » (ex. 'test', 'smoke_test', 'test_voice'), ou
--   * le symptôme commence par « [TEST] » ou « TEST » / « SMOKE ».
-- Tout ce qui est rattaché à une intervention de test (appels, messages, médias, rapports, validations, dataset_items,
-- agent_actions) hérite du marquage.

do $$
declare t text;
begin
  foreach t in array array['interventions','appels','messages','medias','rapports','validations','dataset_items','agent_actions'] loop
    execute format('alter table public.%I add column if not exists est_test boolean not null default false', t);
  end loop;
end $$;
create index if not exists interventions_est_test_idx on public.interventions(est_test) where est_test;

create or replace function public.is_test_label(p text) returns boolean language sql immutable as $$
  select coalesce(p ~* 'test|smoke', false)
$$;

create or replace function public.intervention_est_test(p_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select est_test from public.interventions where id = p_id), false)
$$;

-- interventions
create or replace function public.trg_interventions_est_test() returns trigger language plpgsql as $$
begin
  if new.source_site = 'app' and (public.is_test_label(new.cree_par)
      or coalesce(new.symptome, '') ~* '^\s*(\[test\]|test\M|smoke)') then
    new.est_test := true;
  end if;
  return new;
end $$;
drop trigger if exists interventions_est_test on public.interventions;
create trigger interventions_est_test before insert on public.interventions
  for each row execute function public.trg_interventions_est_test();

-- tables rattachées à une intervention
create or replace function public.trg_child_est_test() returns trigger language plpgsql as $$
declare
  j jsonb := to_jsonb(new);
  v_int text;
begin
  if public.is_test_label(coalesce(j ->> 'created_by', j ->> 'role', j ->> 'agent')) then new.est_test := true; end if;
  v_int := coalesce(j ->> 'intervention_id',
    case when j ->> 'objet_type' = 'intervention' then j ->> 'objet_id' end,
    case when j ->> 'source_type' in ('rapport', 'intervention') then j ->> 'source_id' end);
  if v_int is not null and public.intervention_est_test(v_int) then new.est_test := true; end if;
  return new;
end $$;
do $$
declare t text;
begin
  foreach t in array array['appels','messages','medias','rapports'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_est_test', t);
    execute format('create trigger %I before insert or update of intervention_id on public.%I for each row execute function public.trg_child_est_test()',
      t || '_est_test', t);
  end loop;
  foreach t in array array['validations','dataset_items','agent_actions'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_est_test', t);
    execute format('create trigger %I before insert on public.%I for each row execute function public.trg_child_est_test()', t || '_est_test', t);
  end loop;
end $$;

-- appels : quand create_intervention rattache un appel à une intervention de test, l'appel suit (update of intervention_id ci-dessus)

-- ───────── vues cockpit : on exclut les tests ─────────
create or replace view public.v_interventions_finance with (security_invoker = true) as
  select * from public.mv_interventions_finance
  union all
  select l.* from public.v_interventions_finance_live l
  where l.source_site = 'app' and not public.intervention_est_test(l.id);

create or replace view public.v_kpi_ceo with (security_invoker = true) as
select
  (select sum(ca_total_ht) from public.v_marge_site) as ca_total_ht,
  (select sum(ca_sav_ht) from public.v_marge_site) as ca_sav_ht,
  (select sum(marge_directe) from public.v_marge_site) as marge_directe,
  (select sum(impaye_ht) from public.v_marge_site) as impaye_ht,
  (select count(*) from public.v_interventions_finance where statut_facturation = 'non_facturee') as nb_non_facturees,
  (select montant from public.v_flux_argent where vue = 'facturation' and cible = 'Non facturé (estimé)' and source = 'Lyon') as non_facture_lyon_estime,
  (select count(*) from public.interventions where cree_par <> 'import' and not est_test) as interventions_creees_par_agents,
  (select count(*) from public.validations where not est_test) as validations_bureau,
  (select coalesce(sum(duree_sec), 0) from public.validations where not est_test) as secondes_validation;

-- ───────── purge (service_role uniquement) ─────────
-- Les fichiers du bucket medias se suppriment par l'API Storage : node supabase/seed/purge-tests.mjs le fait avant d'appeler purge_tests().
create or replace function public.purge_tests() returns table (table_name text, lignes_supprimees bigint)
language plpgsql security definer set search_path = public as $$
declare n bigint;
begin
  delete from public.dataset_items where est_test or (source_type in ('rapport','intervention') and source_id in (select id from public.interventions where est_test));
  get diagnostics n = row_count; table_name := 'dataset_items'; lignes_supprimees := n; return next;
  delete from public.validations where est_test or (objet_type = 'intervention' and objet_id in (select id from public.interventions where est_test));
  get diagnostics n = row_count; table_name := 'validations'; lignes_supprimees := n; return next;
  delete from public.medias where est_test or intervention_id in (select id from public.interventions where est_test);
  get diagnostics n = row_count; table_name := 'medias'; lignes_supprimees := n; return next;
  delete from public.rapports where est_test or intervention_id in (select id from public.interventions where est_test);
  get diagnostics n = row_count; table_name := 'rapports'; lignes_supprimees := n; return next;
  delete from public.messages where est_test or intervention_id in (select id from public.interventions where est_test);
  get diagnostics n = row_count; table_name := 'messages'; lignes_supprimees := n; return next;
  delete from public.appels where est_test or intervention_id in (select id from public.interventions where est_test);
  get diagnostics n = row_count; table_name := 'appels'; lignes_supprimees := n; return next;
  delete from public.agent_actions where est_test or (objet_type = 'intervention' and objet_id in (select id from public.interventions where est_test));
  get diagnostics n = row_count; table_name := 'agent_actions'; lignes_supprimees := n; return next;
  delete from public.interventions where est_test and source_site = 'app';
  get diagnostics n = row_count; table_name := 'interventions'; lignes_supprimees := n; return next;
end $$;
revoke execute on function public.purge_tests() from public, anon, authenticated;

-- Marquer / démarquer à la main (service_role) : select public.mark_test('INT-…');
create or replace function public.mark_test(p_intervention_id text, p_est_test boolean default true) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.interventions set est_test = p_est_test where id = p_intervention_id and source_site = 'app';
  update public.appels set est_test = p_est_test where intervention_id = p_intervention_id;
  update public.messages set est_test = p_est_test where intervention_id = p_intervention_id;
  update public.medias set est_test = p_est_test where intervention_id = p_intervention_id;
  update public.rapports set est_test = p_est_test where intervention_id = p_intervention_id;
  update public.validations set est_test = p_est_test where objet_type = 'intervention' and objet_id = p_intervention_id;
  update public.dataset_items set est_test = p_est_test where source_id = p_intervention_id;
  update public.agent_actions set est_test = p_est_test where objet_type = 'intervention' and objet_id = p_intervention_id;
end $$;
revoke execute on function public.mark_test(text, boolean) from public, anon, authenticated;

-- Rattrapage : les essais de build du voice-agent (19/12, 14h26 → 14h39, avant cette migration) sont des tests.
update public.interventions set est_test = true where source_site = 'app' and created_at < timestamptz '2026-12-19 14:45:00+01';
update public.appels set est_test = true where started_at < timestamptz '2026-12-19 14:45:00+01';
update public.agent_actions set est_test = true where created_at < timestamptz '2026-12-19 14:45:00+01';

-- « Admin hours freed » pour le cockpit, en deux sections strictement séparées :
--  * realised_since_go_live : ce que Frost a réellement évité depuis la mise en ligne (lignes non test, créées par l'app) ;
--  * potential_from_2024_2026_call_logs : le gisement mesuré dans l'historique Aircall (01/12/2024 → 30/11/2026), PAS un gain réalisé.
-- Le temps de saisie évité n'est pas mesuré dans les données du cas : il n'est pas inventé (heures = null quand inconnu).

insert into public.app_config (key, value) values ('go_live', '2026-12-19') on conflict (key) do nothing;

create or replace view public.v_admin_hours with (security_invoker = true) as
with cfg as (
  select coalesce((select value::date from public.app_config where key = 'go_live'), date '2026-12-19') as go_live
),
-- durée moyenne mesurée d'un appel « nouvelle panne » décroché par un humain (historique Aircall)
intake as (
  select avg(duree_s) / 60.0 as min_par_appel from public.appels_aircall where motif = 'nouvelle_panne' and decroche
),
kelvin as (
  select count(*) as n from public.interventions i, cfg
  where i.source_site = 'app' and not i.est_test and i.cree_par = 'Kelvin' and i.created_at >= cfg.go_live
),
val as (
  select count(*) as n, coalesce(sum(duree_sec), 0) / 60.0 as minutes from public.validations v, cfg
  where not v.est_test and v.created_at >= cfg.go_live
),
rep as (
  select count(*) as n from public.rapports r, cfg where not r.est_test and r.created_at >= cfg.go_live
),
calls as (
  select
    count(*) filter (where motif = 'suivi_intervention') as suivi_n,
    sum(duree_s) filter (where motif = 'suivi_intervention') / 3600.0 as suivi_h,
    count(*) filter (where motif = 'nouvelle_panne') as panne_n,
    sum(duree_s) filter (where motif = 'nouvelle_panne') / 3600.0 as panne_h,
    count(*) filter (where not decroche) as nd_n,
    sum(attente_s) filter (where not decroche) / 3600.0 as nd_attente_h
  from public.appels_aircall
)
select 'realised_since_go_live' as section, 1 as ordre, 'kelvin_intake_calls' as indicateur,
  'Intake calls handled by Kelvin (interventions created)' as libelle,
  k.n as nombre, round(k.n * it.min_par_appel / 60.0, 2) as heures, null::numeric as heures_par_an,
  'interventions (cree_par = Kelvin, not test) × ' || round(it.min_par_appel, 2) || ' min, the measured average human intake call (Aircall, motif nouvelle_panne)' as methode
from kelvin k, intake it
union all
select 'realised_since_go_live', 2, 'office_validation_time',
  'Office time spent validating (one-click instead of typing) — a cost, not a saving',
  v.n, round(v.minutes / 60.0, 2), null, 'sum of validations.duree_sec since go-live (not test)'
from val v
union all
select 'realised_since_go_live', 3, 'net_hours_freed', 'Net office hours freed since go-live',
  null, round(k.n * it.min_par_appel / 60.0 - v.minutes / 60.0, 2), null, 'kelvin_intake_calls − office_validation_time'
from kelvin k, intake it, val v
union all
select 'realised_since_go_live', 4, 'reports_written_in_app', 'Field reports written in the app (no paper re-typing)',
  r.n, null, null, 'count of rapports since go-live; re-typing time is not measured in the case data, so no hours are claimed'
from rep r
union all
select 'potential_from_2024_2026_call_logs', 10, 'status_calls', 'Potential, from 2024-2026 call logs: "where is my technician?" calls',
  c.suivi_n, round(c.suivi_h, 0), round(c.suivi_h / 2, 0), 'Aircall motif suivi_intervention, answered duration, 2 years'
from calls c
union all
select 'potential_from_2024_2026_call_logs', 11, 'intake_calls', 'Potential, from 2024-2026 call logs: new-breakdown intake calls',
  c.panne_n, round(c.panne_h, 0), round(c.panne_h / 2, 0), 'Aircall motif nouvelle_panne, answered duration, 2 years'
from calls c
union all
select 'potential_from_2024_2026_call_logs', 12, 'unanswered_calls', 'Potential, from 2024-2026 call logs: unanswered calls (hours = time callers waited)',
  c.nd_n, round(c.nd_attente_h, 0), round(c.nd_attente_h / 2, 0), 'Aircall decroche = non, sum of attente_s, 2 years'
from calls c
union all
select 'potential_from_2024_2026_call_logs', 13, 'lyon_paper_reports', 'Potential, from 2024-2026 data: Lyon paper job sheets re-typed by hand',
  (select count(*) from public.interventions where source_file = 'interventions_lyon.csv'), null, null,
  'every Lyon job sheet is re-typed (median 8 days later); typing time is not in the data, so no hours are claimed';

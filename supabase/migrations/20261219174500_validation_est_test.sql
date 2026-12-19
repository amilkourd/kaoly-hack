-- Une décision sur un objet de test est un test : validations / agent_actions héritent de est_test de l'objet décidé
-- (intervention, facture, devis), pas seulement de l'intervention. Demande web-builder 16:45.
create or replace function public.objet_est_test(p_type text, p_id text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(case p_type
    when 'intervention' then (select est_test from public.interventions where id = p_id)
    when 'facture' then (select est_test from public.factures where id = p_id)
    when 'devis' then (select est_test from public.devis where id = p_id)
    when 'rapport' then (select r.est_test from public.rapports r where r.id::text = p_id)
  end, false)
$$;

create or replace function public.trg_child_est_test() returns trigger language plpgsql as $$
declare
  j jsonb := to_jsonb(new);
  v_int text;
begin
  if public.is_test_label(coalesce(j ->> 'created_by', j ->> 'role', j ->> 'agent')) then new.est_test := true; end if;
  v_int := coalesce(j ->> 'intervention_id',
    case when j ->> 'source_type' in ('rapport', 'intervention') then j ->> 'source_id' end);
  if v_int is not null and public.intervention_est_test(v_int) then new.est_test := true; end if;
  if j ->> 'objet_type' is not null and public.objet_est_test(j ->> 'objet_type', j ->> 'objet_id') then new.est_test := true; end if;
  return new;
end $$;

-- rattrapage par identifiant : décisions dont l'objet est un test mais qui ne sont pas marquées
update public.validations v set est_test = true
where not v.est_test and public.objet_est_test(v.objet_type, v.objet_id);
update public.agent_actions a set est_test = true
where not a.est_test and a.objet_type is not null and public.objet_est_test(a.objet_type, a.objet_id);

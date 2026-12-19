-- write_report enregistre les pièces posées dans pieces_utilisees (source = 'app') pour que le coût pièces
-- de l'intervention apparaisse dans le cockpit ; l'import garde source = 'import' (réconciliation inchangée).
alter table public.pieces_utilisees add column if not exists source text not null default 'import';

create or replace function public.write_report(
  p_intervention_id text, p_panne_constatee text, p_code_panne text default null, p_resultat text default 'resolu',
  p_texte text default null, p_pieces jsonb default '[]'::jsonb, p_technicien_id text default null,
  p_dicte boolean default false, p_duree_min int default null)
returns public.rapports
language plpgsql security definer set search_path = public as $$
declare
  v_i public.interventions;
  v_r public.rapports;
begin
  select * into v_i from public.interventions where id = p_intervention_id;
  if not found then raise exception 'Unknown intervention: %', p_intervention_id using errcode = 'P0002'; end if;
  if p_resultat is not null and p_resultat not in ('resolu', 'piece_a_commander', 'non_resolu', 'devis_a_faire') then
    raise exception 'Invalid result: % (expected resolu, piece_a_commander, non_resolu or devis_a_faire)', p_resultat using errcode = '22023';
  end if;

  insert into public.rapports (intervention_id, technicien_id, panne_constatee, code_panne, resultat, pieces, texte, dicte, duree_min)
  values (p_intervention_id, coalesce(p_technicien_id, v_i.technicien_id), p_panne_constatee, p_code_panne, p_resultat,
    coalesce(p_pieces, '[]'::jsonb), p_texte, coalesce(p_dicte, false), p_duree_min)
  returning * into v_r;

  -- pièces posées → pieces_utilisees (coût au prix d'achat dans le cockpit)
  insert into public.pieces_utilisees (intervention_id, ref_piece, quantite, origine, source)
  select p_intervention_id, x ->> 'ref', coalesce((x ->> 'quantite')::numeric, 1), coalesce(x ->> 'origine', 'vehicule'), 'app'
  from jsonb_array_elements(case when jsonb_typeof(p_pieces) = 'array' then p_pieces else '[]'::jsonb end) x
  where x ->> 'ref' is not null;

  update public.interventions
     set statut = 'terminee', resultat = p_resultat, code_panne = coalesce(p_code_panne, code_panne),
         compte_rendu = coalesce(p_texte, p_panne_constatee), rapport = 'app',
         duree_min = coalesce(p_duree_min, duree_min), debut = coalesce(debut, now()),
         date_prevue = coalesce(date_prevue, (now() at time zone 'Europe/Paris')::date),
         technicien_id = coalesce(technicien_id, p_technicien_id)
   where id = p_intervention_id;

  -- couple « symptôme → vraie panne » pour le modèle de diagnostic : textes anonymisés, jamais le brut
  if v_i.symptome is not null and p_code_panne is not null then
    insert into public.dataset_items (dataset, source_type, source_id, site, entree, label, texte_anonymise, features)
    values ('diagnostic', 'rapport', p_intervention_id, v_i.site, public.anonymize_text(v_i.symptome), p_code_panne,
      public.anonymize_text(coalesce(p_texte, p_panne_constatee)),
      jsonb_build_object('panne_predite', v_i.panne_predite, 'confiance', v_i.confiance, 'resultat', p_resultat,
        'type', v_i.type, 'priorite', v_i.priorite, 'canal', v_i.canal,
        'equipement_type', (select e.type from public.equipements e where e.id = v_i.equipement_id),
        'anonymise', true));
  end if;

  perform public.log_action('terrain', 'write_report', 'intervention', p_intervention_id,
    jsonb_build_object('code_panne', p_code_panne, 'resultat', p_resultat, 'pieces', p_pieces), to_jsonb(v_r));
  return v_r;
end $$;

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
  delete from public.pieces_utilisees where source = 'app' and intervention_id in (select id from public.interventions where est_test);
  get diagnostics n = row_count; table_name := 'pieces_utilisees'; lignes_supprimees := n; return next;
  delete from public.interventions where est_test and source_site = 'app';
  get diagnostics n = row_count; table_name := 'interventions'; lignes_supprimees := n; return next;
end $$;
revoke execute on function public.purge_tests() from public, anon, authenticated;

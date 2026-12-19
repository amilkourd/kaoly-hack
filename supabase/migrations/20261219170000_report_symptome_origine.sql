-- write_report : symptôme d'origine pour les revisites du planning, contexte structuré pour le dataset.
-- Constat sur data/interventions/interventions_planifiees.csv : 95 revisites ont une intervention d'origine (95 avec symptôme,
-- 62 avec code panne) ; 50 dépannages et 45 préventives n'ont AUCUN symptôme (notes de dispatch génériques, rien dans
-- courriels.jsonl ni teams.jsonl) → aucun symptôme n'est fabriqué.

create or replace function public.write_report(
  p_intervention_id text, p_panne_constatee text, p_code_panne text default null, p_resultat text default 'resolu',
  p_texte text default null, p_pieces jsonb default '[]'::jsonb, p_technicien_id text default null,
  p_dicte boolean default false, p_duree_min int default null)
returns public.rapports
language plpgsql security definer set search_path = public as $$
declare
  v_i public.interventions;
  v_r public.rapports;
  v_fid text;
  v_sym text; v_sym_src text; v_orig_code text;
  v_eq_type text; v_eq_marque text; v_eq_age int; v_hist int; v_last_code text; v_mois int;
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

  -- facture brouillon (grille tarifaire + conditions de contrat du cas), à valider par le bureau
  v_fid := public.draft_invoice(p_intervention_id);
  if v_fid is not null then
    update public.rapports set facture_id = v_fid where id = v_r.id returning * into v_r;
  end if;

  -- couple « symptôme → vraie panne » pour le modèle de diagnostic (textes anonymisés, jamais le brut).
  -- Symptôme : celui de l'intervention ; pour une revisite sans symptôme (planning du cas), celui de l'intervention d'origine.
  -- Sans symptôme dans les données (dépannages / préventives planifiés) : entree nulle, symptome_disponible = false, contexte seul.
  v_sym := v_i.symptome;
  v_sym_src := case when v_i.symptome is not null then 'intervention' end;
  if v_sym is null and v_i.intervention_origine is not null then
    select o.symptome, o.code_panne into v_sym, v_orig_code from public.interventions o where o.id = v_i.intervention_origine;
    if v_sym is not null then v_sym_src := 'intervention_origine'; end if;
  end if;
  select e.type, e.marque, extract(year from age(coalesce(v_i.date_prevue, current_date), e.date_mise_en_service))::int
    into v_eq_type, v_eq_marque, v_eq_age
  from public.equipements e where e.id = v_i.equipement_id;
  select count(*), (array_agg(h.code_panne order by coalesce(h.debut::date, h.date_prevue) desc) filter (where h.code_panne is not null))[1]
    into v_hist, v_last_code
  from public.interventions h
  where v_i.equipement_id is not null and h.equipement_id = v_i.equipement_id and h.id <> p_intervention_id
    and coalesce(h.debut::date, h.date_prevue) < coalesce(v_i.date_prevue, current_date);
  v_mois := extract(month from coalesce(v_i.date_prevue, current_date))::int;

  if p_code_panne is not null then
    insert into public.dataset_items (dataset, source_type, source_id, site, entree, label, texte_anonymise, features)
    values ('diagnostic', 'rapport', p_intervention_id, v_i.site, public.anonymize_text(v_sym), p_code_panne,
      public.anonymize_text(coalesce(p_texte, p_panne_constatee)),
      jsonb_build_object(
        'anonymise', true,
        'symptome_disponible', v_sym is not null,
        'symptome_source', v_sym_src,                       -- intervention / intervention_origine / null
        'intervention_origine', v_i.intervention_origine,
        'code_panne_origine', v_orig_code,
        'panne_predite', v_i.panne_predite, 'confiance', v_i.confiance, 'resultat', p_resultat,
        'type', v_i.type, 'priorite', v_i.priorite, 'canal', v_i.canal,
        'equipement_type', v_eq_type, 'equipement_marque', v_eq_marque, 'equipement_age_ans', v_eq_age,
        'historique_interventions', v_hist, 'dernier_code_panne', v_last_code,
        'mois', v_mois,
        'saison', case when v_mois in (12, 1, 2) then 'winter' when v_mois in (3, 4, 5) then 'spring'
                       when v_mois in (6, 7, 8) then 'summer' else 'autumn' end));
  end if;

  perform public.log_action('terrain', 'write_report', 'intervention', p_intervention_id,
    jsonb_build_object('code_panne', p_code_panne, 'resultat', p_resultat, 'pieces', p_pieces), to_jsonb(v_r));
  return v_r;
end $$;

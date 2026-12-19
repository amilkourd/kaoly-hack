-- Index compact du cerveau (incident disque plein, 15h40).
-- Codifie l'état posé à la main en base par l'orchestrateur : rien ne change au comportement.
--  * L'index HNSW sur les 1536 dimensions (brain_chunks_embedding_hnsw) est supprimé : trop lourd.
--  * Index HNSW compact sur les 512 premières dimensions renormalisées, en demi-précision (~57 Mo).
--  * match_brain_chunks en plpgsql : 120 candidats par l'index compact puis classement exact sur le
--    vecteur complet (similarités exactes) ; filtre équipement/client = recherche exacte directe.
-- Idempotente : rejouable sans effet.

-- Charge la bibliothèque vector dans la session : sans cela, `set hnsw.iterative_scan` dans
-- l'en-tête de la fonction est refusé (42501, paramètre inconnu pour un rôle non superutilisateur).
set search_path = public, extensions;
select '[1,2]'::vector(2) <=> '[1,2]'::vector(2);

drop index if exists public.brain_chunks_embedding_hnsw;

create index if not exists brain_chunks_embedding_h512 on public.brain_chunks
  using hnsw ((l2_normalize(subvector(embedding, 1, 512))::halfvec(512)) halfvec_cosine_ops);

create or replace function public.match_brain_chunks(
  p_embedding vector, p_match_count integer default 8, p_site text default null,
  p_equipement_id text default null, p_client_id text default null, p_include_tests boolean default false)
returns table (id uuid, source_type text, source_id text, chunk_index integer, site text, client_id text,
  equipement_id text, intervention_id text, date_source timestamptz, titre text, texte_anonymise text,
  metadata jsonb, similarity double precision)
language plpgsql stable
set search_path to 'public', 'extensions'
set "hnsw.iterative_scan" to 'relaxed_order'
set plan_cache_mode to 'force_custom_plan'
as $function$
declare
  n int := greatest(1, least(coalesce(p_match_count, 8), 50));
  q halfvec(512) := l2_normalize(subvector(p_embedding, 1, 512))::halfvec(512);
begin
  if p_equipement_id is not null or p_client_id is not null then
    -- Filtre sélectif : quelques dizaines de lignes, recherche exacte sur le vecteur complet.
    return query
      select b.id, b.source_type, b.source_id, b.chunk_index, b.site, b.client_id, b.equipement_id,
             b.intervention_id, b.date_source, b.titre, b.texte_anonymise, b.metadata,
             1 - (b.embedding <=> p_embedding) as similarity
      from public.brain_chunks b
      where b.embedding is not null
        and (p_include_tests or not b.est_test)
        and (p_site is null or b.site = p_site)
        and (p_equipement_id is null or b.equipement_id = p_equipement_id)
        and (p_client_id is null or b.client_id = p_client_id)
      order by b.embedding <=> p_embedding
      limit n;
  else
    -- Deux temps : 120 candidats par l'index compact (512 premières dimensions, demi-précision),
    -- puis classement exact sur le vecteur complet. Les similarités renvoyées sont exactes.
    perform set_config('enable_seqscan', 'off', true);
    perform set_config('enable_bitmapscan', 'off', true);
    return query
      with cand as materialized (
        select b.id, b.source_type, b.source_id, b.chunk_index, b.site, b.client_id, b.equipement_id,
               b.intervention_id, b.date_source, b.titre, b.texte_anonymise, b.metadata, b.embedding
        from public.brain_chunks b
        where b.embedding is not null
          and (p_include_tests or not b.est_test)
          and (p_site is null or b.site = p_site)
        order by (l2_normalize(subvector(b.embedding, 1, 512))::halfvec(512)) <=> q
        limit 120
      )
      select c.id, c.source_type, c.source_id, c.chunk_index, c.site, c.client_id, c.equipement_id,
             c.intervention_id, c.date_source, c.titre, c.texte_anonymise, c.metadata,
             1 - (c.embedding <=> p_embedding) as similarity
      from cand c
      order by c.embedding <=> p_embedding
      limit n;
  end if;
end $function$;

grant execute on function public.match_brain_chunks(vector, integer, text, text, text, boolean) to anon, authenticated, service_role;

reset search_path;

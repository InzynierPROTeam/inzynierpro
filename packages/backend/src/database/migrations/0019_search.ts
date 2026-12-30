import { Effect } from 'effect'
import { SqlClient } from 'effect/sql'

export default Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient
  yield* sql`CREATE TABLE search_entries (
    kind text NOT NULL,
    material_id uuid NOT NULL,
    entry_key text NOT NULL,
    document_id uuid,
    edition_id uuid,
    state text NOT NULL,
    staff_only boolean NOT NULL,
    heading text NOT NULL,
    content text NOT NULL,
    normalized text NOT NULL,
    terms tsvector NOT NULL,
    semantic_group text,
    variant_group text,
    PRIMARY KEY (kind, material_id, entry_key)
  )`
  yield* sql`CREATE INDEX search_terms ON search_entries USING gin(terms)`
  yield* sql`CREATE INDEX search_trigrams ON search_entries USING gin(normalized gin_trgm_ops)`
  yield* sql`CREATE FUNCTION search_text(value jsonb) RETURNS text LANGUAGE sql IMMUTABLE AS $$
    SELECT string_agg(item #>> '{}',' ') FROM jsonb_path_query(value,'$.**.text'::jsonpath,'{}',true) item
  $$`
  yield* sql`CREATE FUNCTION refresh_search(source text, target uuid) RETURNS void LANGUAGE plpgsql AS $$
  BEGIN
    DELETE FROM search_entries WHERE (source IS NULL OR kind = source)
      AND (target IS NULL OR material_id = target);
    INSERT INTO search_entries(kind,material_id,entry_key,document_id,edition_id,state,staff_only,heading,content,normalized,terms,semantic_group,variant_group)
    WITH entries(kind,material_id,entry_key,document_id,edition_id,state,staff_only,heading,answers,detail,semantic_group,variant_group) AS (
      SELECT 'candidate',id,'',CASE WHEN metadata#>>'{classification,documentId}' ~* '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' THEN (metadata#>>'{classification,documentId}')::uuid END,NULL::uuid,status,true,question,
        concat_ws(' ',metadata->>'answer',search_text(metadata->'answers')),metadata->>'explanation',
        metadata#>>'{classification,semanticGroupId}',metadata#>>'{classification,variantGroupId}'
      FROM question_candidates
      UNION ALL
      SELECT 'written',q.id,r.id::text,q.document_id,NULL,
        CASE WHEN r.published_at IS NULL AND r.verified_at IS NOT NULL THEN 'verified' WHEN r.published_at IS NULL THEN 'draft' ELSE 'published' END,r.published_at IS NULL,r.body,
        (SELECT string_agg(a.text,' ') FROM question_answers a WHERE a.question_revision_id=r.id),search_text(r.explanation),NULL,NULL
      FROM written_questions q JOIN question_revisions r ON r.question_id=q.id
      WHERE (r.id=q.current_revision_id OR r.published_at IS NULL) AND r.withdrawn_at IS NULL
      UNION ALL
      SELECT 'oral',q.id,r.id::text,NULL,NULL,
        CASE WHEN r.published_at IS NULL AND r.verified_at IS NOT NULL THEN 'verified' WHEN r.published_at IS NULL THEN 'draft' ELSE 'published' END,r.published_at IS NULL,r.body_text,
        NULL,search_text(r.answer),NULL,NULL
      FROM oral_questions q JOIN oral_revisions r ON r.question_id=q.id
      WHERE (r.id=q.current_revision_id OR r.published_at IS NULL) AND r.withdrawn_at IS NULL
      UNION ALL
      SELECT 'document',id,'',id,current_edition_id,'published',current_edition_id IS NULL,
        concat_ws(' ',title,abbreviation,code),NULL,NULL,NULL,NULL FROM reference_documents
      UNION ALL
      SELECT 'fragment',d.id,s.address,d.id,s.edition_id,s.status,s.status <> 'in_force',
        concat_ws(' ',s.address,s.marker,s.title),search_text(s.content),NULL,NULL,NULL
      FROM reference_documents d JOIN document_section_contents s ON s.edition_id=d.current_edition_id
    )
    SELECT kind,material_id,entry_key,document_id,edition_id,state,staff_only,heading,
      concat_ws(' ',heading,answers,detail),lower(unaccent(concat_ws(' ',heading,answers,detail))),
      setweight(to_tsvector('public.polish',heading),'A') ||
      setweight(to_tsvector('public.polish',coalesce(answers,'')),'B') ||
      setweight(to_tsvector('public.polish',coalesce(detail,'')),'C'),semantic_group,variant_group
    FROM entries WHERE (source IS NULL OR kind=source) AND (target IS NULL OR material_id=target);
  END $$`
  yield* sql`CREATE FUNCTION sync_search() RETURNS trigger LANGUAGE plpgsql AS $$
  DECLARE
    record_data jsonb := coalesce(to_jsonb(NEW),to_jsonb(OLD));
    target uuid := (record_data->>TG_ARGV[1])::uuid;
  BEGIN
    IF TG_TABLE_NAME='question_answers' THEN
      SELECT question_id INTO target FROM question_revisions WHERE id=target;
    ELSIF TG_TABLE_NAME='document_section_contents' THEN
      SELECT id INTO target FROM reference_documents WHERE current_edition_id=target;
    END IF;
    IF target IS NOT NULL THEN
      PERFORM refresh_search(TG_ARGV[0],target);
      IF TG_TABLE_NAME='reference_documents' THEN
        PERFORM refresh_search('fragment',target);
      END IF;
    END IF;
    RETURN NULL;
  END $$`
  yield* sql`CREATE TRIGGER index_question_candidates AFTER INSERT OR UPDATE OR DELETE ON question_candidates FOR EACH ROW EXECUTE FUNCTION sync_search('candidate','id')`
  yield* sql`CREATE TRIGGER index_written_questions AFTER INSERT OR UPDATE OR DELETE ON written_questions FOR EACH ROW EXECUTE FUNCTION sync_search('written','id')`
  yield* sql`CREATE TRIGGER index_question_revisions AFTER INSERT OR UPDATE OR DELETE ON question_revisions FOR EACH ROW EXECUTE FUNCTION sync_search('written','question_id')`
  yield* sql`CREATE TRIGGER index_question_answers AFTER INSERT OR UPDATE OR DELETE ON question_answers FOR EACH ROW EXECUTE FUNCTION sync_search('written','question_revision_id')`
  yield* sql`CREATE TRIGGER index_oral_questions AFTER INSERT OR UPDATE OR DELETE ON oral_questions FOR EACH ROW EXECUTE FUNCTION sync_search('oral','id')`
  yield* sql`CREATE TRIGGER index_oral_revisions AFTER INSERT OR UPDATE OR DELETE ON oral_revisions FOR EACH ROW EXECUTE FUNCTION sync_search('oral','question_id')`
  yield* sql`CREATE TRIGGER index_reference_documents AFTER INSERT OR UPDATE OR DELETE ON reference_documents FOR EACH ROW EXECUTE FUNCTION sync_search('document','id')`
  yield* sql`CREATE TRIGGER index_document_section_contents AFTER INSERT OR UPDATE OR DELETE ON document_section_contents FOR EACH ROW EXECUTE FUNCTION sync_search('fragment','edition_id')`
  yield* sql`SELECT refresh_search(NULL,NULL)`
  yield* sql`CREATE FUNCTION search_material(
    phrase text, staff boolean, material text DEFAULT NULL, similar_to uuid DEFAULT NULL,
    document_filter uuid DEFAULT NULL, state_filter text DEFAULT NULL,
    path_filter uuid DEFAULT NULL, scope_filter uuid DEFAULT NULL,
    batch_filter uuid DEFAULT NULL, candidate_kind text DEFAULT NULL, origin_filter text DEFAULT NULL
  ) RETURNS TABLE(kind text,owner_id uuid,entry_key text,score real,approximate boolean,snippet text,reasons text[],matched_body text,matched_state text)
  LANGUAGE sql STABLE AS $$
    WITH input AS (
      SELECT lower(unaccent(trim(phrase))) needle,
        websearch_to_tsquery('public.polish',phrase) words,
        regexp_replace(regexp_replace(lower(trim(phrase)),'§','par'), '([a-z]+)[.]? +([0-9]+[a-z]?)','\\1:\\2','g') address
    ), query AS (
      SELECT *,CASE WHEN phrase ~ '[[:alnum:]]$' AND words::text ~ '(^| & | [|] )''[^'']+''$'
        THEN (words::text || ':*')::tsquery ELSE words END terms FROM input
    ), seed AS (
      SELECT * FROM search_entries
      WHERE material_id=similar_to AND kind IN ('written','oral','candidate') AND (staff OR NOT staff_only)
      ORDER BY staff_only DESC LIMIT 1
    ), eligible AS (
      SELECT e.*,q.terms search_terms,q.needle,
        e.kind='fragment' AND e.entry_key=replace(q.address,' ','/') exact_address,
        e.terms @@ q.terms full_match,
        array_remove(ARRAY[
          CASE WHEN staff AND e.variant_group=s.variant_group THEN 'variant' END,
          CASE WHEN staff AND e.semantic_group=s.semantic_group THEN 'semantic' END,
          CASE WHEN similarity(lower(unaccent(e.heading)),lower(unaccent(s.heading))) >= 0.3 THEN 'trigram' END,
          CASE WHEN tsvector_to_array(e.terms) && tsvector_to_array(s.terms) THEN 'lexeme' END
        ],NULL) evidence,
        similarity(lower(unaccent(e.heading)),lower(unaccent(s.heading))) proximity
      FROM search_entries e CROSS JOIN query q LEFT JOIN seed s ON true
      WHERE (staff OR NOT e.staff_only)
        AND (material IS NULL OR e.kind=material)
        AND (document_filter IS NULL OR e.document_id=document_filter OR (e.kind='oral' AND EXISTS (
          SELECT FROM question_references r WHERE r.oral_revision_id::text=e.entry_key AND r.document_id=document_filter)))
        AND ((batch_filter IS NULL AND candidate_kind IS NULL AND origin_filter IS NULL) OR EXISTS (
          SELECT FROM question_candidates c WHERE c.id=e.material_id
            AND (batch_filter IS NULL OR c.batch_id=batch_filter)
            AND (candidate_kind IS NULL OR c.kind=candidate_kind)
            AND (origin_filter IS NULL OR c.origin=origin_filter)))
        AND (state_filter IS NULL OR e.state=state_filter)
        AND (similar_to IS NULL OR (s.material_id IS NOT NULL AND e.material_id<>similar_to AND e.kind IN ('written','oral','candidate')))
        AND (path_filter IS NULL OR CASE e.kind
          WHEN 'oral' THEN EXISTS (SELECT FROM path_oral_questions p WHERE p.question_id=e.material_id AND p.qualification_path_id=path_filter)
          WHEN 'written' THEN EXISTS (SELECT FROM path_questions p WHERE p.question_id=e.material_id AND p.qualification_path_id=path_filter)
          ELSE EXISTS (SELECT FROM path_documents p WHERE p.document_id=e.document_id AND p.qualification_path_id=path_filter) END)
        AND (scope_filter IS NULL OR CASE WHEN e.kind='oral' THEN EXISTS (
          SELECT FROM path_scope_versions v JOIN path_oral_questions o USING (qualification_path_id)
          WHERE v.id=scope_filter AND o.question_id=e.material_id AND (path_filter IS NULL OR v.qualification_path_id=path_filter))
          ELSE EXISTS (SELECT FROM path_scope_documents p WHERE p.scope_version_id=scope_filter
          AND p.document_id=e.document_id AND (path_filter IS NULL OR p.qualification_path_id=path_filter)
          AND (e.edition_id IS NULL OR p.edition_id=e.edition_id)
            AND (e.kind<>'written' OR EXISTS (SELECT FROM path_questions pq WHERE pq.question_id=e.material_id
              AND pq.qualification_path_id=p.qualification_path_id))) END)
    ), ranked AS (
      SELECT *,bool_or(full_match OR exact_address) OVER () has_match FROM eligible
      WHERE CASE WHEN similar_to IS NOT NULL THEN cardinality(evidence)>0
        ELSE needle='' OR full_match OR exact_address OR (needle !~ '[0-9a-f]{8}-[0-9a-f]{4}-' AND needle <% normalized) END
    )
    SELECT DISTINCT ON (kind,material_id,CASE WHEN kind='fragment' THEN entry_key END)
      kind,material_id,entry_key,
      CASE WHEN similar_to IS NOT NULL THEN proximity+cardinality(evidence)
        WHEN exact_address THEN 10000::real WHEN full_match THEN ts_rank_cd(terms,search_terms)
        ELSE word_similarity(needle,normalized) END AS score,
      similar_to IS NULL AND needle<>'' AND NOT has_match,
      ts_headline('public.polish',content,search_terms,'MaxWords=25, MinWords=8'),
      CASE WHEN similar_to IS NOT NULL THEN evidence WHEN exact_address THEN ARRAY['address']
        WHEN full_match THEN ARRAY['text'] ELSE ARRAY['trigram'] END,heading,state
    FROM ranked WHERE similar_to IS NOT NULL OR NOT has_match OR full_match OR exact_address
    ORDER BY kind,material_id,CASE WHEN kind='fragment' THEN entry_key END,score DESC,entry_key
  $$`
})

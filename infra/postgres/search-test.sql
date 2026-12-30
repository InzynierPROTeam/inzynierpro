BEGIN;
DO $$
DECLARE
  question uuid;
  revision uuid;
  doc uuid;
  edition uuid;
  batch uuid;
  first_id uuid;
  second_id uuid;
BEGIN
  INSERT INTO candidate_batches(origin,label) VALUES ('manual','Search') RETURNING id INTO batch;
  INSERT INTO question_candidates(batch_id,origin,kind,question,metadata)
  VALUES (batch,'manual','oral','Izolacja budynku','{"classification":{"variantGroupId":"v1"}}') RETURNING id INTO first_id;
  INSERT INTO question_candidates(batch_id,origin,kind,question,metadata)
  VALUES (batch,'manual','oral','Izolacja fundamentu','{"answer":"budynek","classification":{"variantGroupId":"v1"}}') RETURNING id INTO second_id;
  PERFORM refresh_search('candidate',first_id);
  PERFORM refresh_search('candidate',second_id);
  IF (SELECT owner_id FROM search_material('budynek',true,'candidate') WHERE owner_id IN (first_id,second_id) ORDER BY score DESC LIMIT 1) IS DISTINCT FROM first_id THEN
    RAISE EXCEPTION 'Stem must outrank answer';
  END IF;
  IF EXISTS (SELECT FROM search_material('budynek',false,'candidate')) THEN
    RAISE EXCEPTION 'Private candidate exposed';
  END IF;
  IF NOT EXISTS (SELECT FROM search_material('izolacjja',true,'candidate') WHERE owner_id = first_id AND approximate) THEN
    RAISE EXCEPTION 'Missing approximate match';
  END IF;
  IF NOT EXISTS (SELECT FROM search_material('',true,'candidate',first_id) WHERE owner_id = second_id AND 'variant' = ANY(reasons)) THEN
    RAISE EXCEPTION 'Missing variant';
  END IF;
  UPDATE question_candidates SET status='rejected' WHERE id=first_id;
  PERFORM refresh_search('candidate',first_id);
  IF NOT EXISTS (SELECT FROM search_material('izolacja',true,'candidate',NULL,NULL,'rejected') WHERE owner_id=first_id) THEN
    RAISE EXCEPTION 'Stale candidate status';
  END IF;
  PERFORM refresh_search(NULL,NULL);
  IF NOT EXISTS (SELECT FROM search_material('"izolacja budynku" -fundamentu',true,'candidate') WHERE owner_id=first_id AND NOT approximate) THEN
    RAISE EXCEPTION 'Rebuild lost phrase';
  END IF;
  INSERT INTO reference_documents(kind,code,abbreviation,title)
    VALUES ('regulation','search-' || batch,'WT','Warunki techniczne') RETURNING id INTO doc;
  INSERT INTO written_questions(document_id) VALUES (doc) RETURNING id INTO question;
  INSERT INTO question_revisions(question_id,body,explanation)
    VALUES (question,'Izolacja budynku','{}') RETURNING id INTO revision;
  PERFORM refresh_search('written',question);
  IF EXISTS (SELECT FROM search_material('izolacja',false,'written') WHERE owner_id=question)
    OR NOT EXISTS (SELECT FROM search_material('',true,'written',first_id) WHERE owner_id=question AND 'trigram'=ANY(reasons)) THEN
    RAISE EXCEPTION 'Same-stem draft visibility';
  END IF;
  INSERT INTO question_answers(question_revision_id,text,is_correct) VALUES (revision,'A',true),(revision,'B',false),(revision,'C',false);
  UPDATE question_revisions SET published_at=now(), change_kind='initial', substantive_revision_id=revision WHERE id=revision;
  UPDATE written_questions SET current_revision_id=revision WHERE id=question;
  PERFORM refresh_search('written',question);
  IF NOT EXISTS (SELECT FROM search_material('budynek',false,'written') WHERE owner_id=question) THEN
    RAISE EXCEPTION 'Publication missing';
  END IF;
  INSERT INTO question_revisions(question_id,body,explanation)
    VALUES (question,'Prywatny rękopis','{}');
  PERFORM refresh_search('written',question);
  IF EXISTS (SELECT FROM search_material('rękopis',false,'written') WHERE owner_id=question)
    OR (SELECT count(*) FROM search_material('',true,'written',first_id) WHERE owner_id=question) <> 1 THEN
    RAISE EXCEPTION 'Draft leaked or duplicate owner';
  END IF;
  UPDATE question_revisions SET withdrawn_at=now(), withdrawal_reason='Test' WHERE id=revision;
  UPDATE written_questions SET current_revision_id=NULL WHERE id=question;
  PERFORM refresh_search('written',question);
  IF EXISTS (SELECT FROM search_material('izolacja',false,'written') WHERE owner_id=question) THEN
    RAISE EXCEPTION 'Withdrawal ignored';
  END IF;
  INSERT INTO document_editions(document_id,label,text_kind,effective_from,external_url,availability,published_at)
    VALUES (doc,'WT','original',now(),'https://example.org','full_content',NULL) RETURNING id INTO edition;
  INSERT INTO document_section_contents(edition_id,address,position,content)
    VALUES (edition,'par:12/ust:1/pkt:1',1,'{"content":[{"text":"4 m – w przypadku budynku zwróconego ścianą z oknami lub drzwiami w stronę tej granicy;"}]}');
  UPDATE document_editions SET published_at=now() WHERE id=edition;
  UPDATE reference_documents SET current_edition_id=edition WHERE id=doc;
  PERFORM refresh_search('fragment',doc);
  IF NOT EXISTS (SELECT FROM search_material('§ 12 ust. 1 pkt 1',false,'fragment',NULL,doc) WHERE reasons=ARRAY['address']) THEN
    RAISE EXCEPTION 'Missing address';
  END IF;
  IF NOT EXISTS (SELECT FROM search_material('budynek okn',false,'fragment',NULL,doc) WHERE NOT approximate) THEN
    RAISE EXCEPTION 'Missing inflection or prefix';
  END IF;
  UPDATE reference_documents SET current_edition_id=NULL WHERE id=doc;
  PERFORM refresh_search('fragment',doc);
  IF EXISTS (SELECT FROM search_material('budynek',true,'fragment',NULL,doc)) THEN
    RAISE EXCEPTION 'Stale edition';
  END IF;
END $$;
ROLLBACK;

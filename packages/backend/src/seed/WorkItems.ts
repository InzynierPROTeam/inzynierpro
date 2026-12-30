import { Uuid } from '@inzpro/domain/common/id'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import {
  workEventFix,
  workStatusInProgress,
  workStatusOpen,
} from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Schema } from 'effect'
import { SqlClient, SqlSchema } from 'effect/sql'
import * as Search from '~backend/modules/search/layers.js'
import { SearchIndex } from '~backend/modules/search/public.js'

import { catalogueId } from './CatalogueId.js'
import { publishedQuestionFix } from './WrittenContent.js'

const question = 'e2030000-0000-7000-8000-000000000001'

const seedWorkItemExamples = Effect.fn('Seed.WorkItems.seedWorkItemExamples')(function* (
  admin: UserId,
) {
  const sql = yield* SqlClient.SqlClient
  const recall = 'e2030000-0000-7000-8000-000000000002'
  const app = 'e2030000-0000-7000-8000-000000000003'
  const task = 'e2030000-0000-7000-8000-000000000004'
  const merged = 'e2030000-0000-7000-8000-000000000005'
  const dismissed = 'e2030000-0000-7000-8000-000000000006'
  const reportedQuestion = catalogueId('30', publishedQuestionFix.questionNumber)

  const created =
    yield* sql`INSERT INTO work_items(id,kind,title,status,priority,assignee_id,merged_into,question_id) VALUES
(${question},'question_issue',NULL,'in_progress','high',${admin},NULL,${reportedQuestion}),
(${recall},'recalled_questions',NULL,'open','normal',NULL,NULL,NULL),
(${app},'app_issue',NULL,'done','normal',${admin},NULL,NULL),
(${task},'task','Weryfikacja nazw aktów prawnych','open','urgent',NULL,NULL,NULL),
(${merged},'task','Aktualizacja tytułu ustawy','merged','normal',NULL,${task},NULL),
(${dismissed},'task','Kontrola zarchiwizowanej sesji','dismissed','low',NULL,NULL,NULL)
ON CONFLICT DO NOTHING RETURNING id`

  if (!created.length) {
    return
  }

  yield* sql`WITH selected AS (SELECT p.qualification_path_id,q.id,q.current_revision_id
 FROM written_questions q
 JOIN path_questions p ON p.question_id=q.id
 WHERE q.id = ${reportedQuestion}
 AND q.current_revision_id IS NOT NULL
 ORDER BY p.qualification_path_id
 LIMIT 1),
target AS (INSERT INTO work_targets SELECT ${question},'written_question',id FROM selected),
reports AS (INSERT INTO question_reports(qualification_path_id,question_revision_id,kind,comment,location,client_version,status) SELECT qualification_path_id,current_revision_id,reason,description,'written_session','web','in_review'
 FROM selected CROSS
 JOIN (VALUES ('wrong_answer','Proszę sprawdzić odpowiedź B.'),('explanation_error','Uzasadnienie odwołuje się do innego przepisu.')) AS feedback(reason,description)
 RETURNING id,qualification_path_id)
INSERT INTO work_sources(item_id,type,source_id,path_id,question_type,question_id)
SELECT ${question},'question_report',id,qualification_path_id,${writtenQuestionRevision},${reportedQuestion} FROM reports`
  yield* sql`WITH sets AS (INSERT INTO recalled_question_sets(qualification_path_id,submission_id,exam_session_id,exam_part) SELECT p.id,uuidv7(),e.id,'oral'
 FROM qualification_paths p
 JOIN specializations s ON s.id=p.specialization_id
 JOIN exam_sessions e ON e.general_chamber_id=s.general_chamber_id
 ORDER BY p.id,e.written_at
 LIMIT 1
 RETURNING id,qualification_path_id),
items AS (INSERT INTO recalled_questions(recalled_question_set_id,position,text,wording_certainty) SELECT id,n,body,certainty
 FROM sets CROSS
 JOIN (VALUES(1,'Jakie są obowiązki kierownika budowy?','verbatim'),(2,'Omów odbiór robót zanikających.','unsure')) AS prompts(n,body,certainty))
INSERT INTO work_sources(item_id,type,source_id,path_id) SELECT ${recall},'recalled_question_set',id,qualification_path_id FROM sets`

  const candidates = yield* SqlSchema.findAll({
    Request: Schema.Void,
    Result: Schema.Struct({ id: Uuid }),
    execute: () => sql`WITH batch AS (
    INSERT INTO candidate_batches(origin, label, recalled_set_id)
    SELECT 'recalled', e.name, r.id FROM work_sources w
    JOIN recalled_question_sets r ON r.id = w.source_id
    JOIN exam_sessions e ON e.id = r.exam_session_id
    WHERE w.item_id = ${recall}
    RETURNING id, recalled_set_id
  ), candidate AS (
    INSERT INTO question_candidates(batch_id, origin, kind, question, metadata, recalled_position)
    SELECT b.id, 'recalled', r.exam_part, q.text, jsonb_build_object(
      'examSessionId', e.id,
      'generalChamberId', e.general_chamber_id,
      'districtChamberId', r.district_chamber_id,
      'qualificationPathId', r.qualification_path_id,
      'note', q.note
    ), q.position
    FROM batch b JOIN recalled_question_sets r ON r.id = b.recalled_set_id
    JOIN exam_sessions e ON e.id = r.exam_session_id
    JOIN recalled_questions q ON q.recalled_question_set_id = r.id AND q.position = 1
    RETURNING id
  ), assessment AS (
    INSERT INTO work_assessments(source_id, position, assessment)
    SELECT recalled_set_id, 1, 'candidate' FROM batch
  ), linked AS (
    INSERT INTO candidate_links(candidate_id, target_type, target_id)
    SELECT id, 'work_item', ${recall} FROM candidate
  ), created AS (
    INSERT INTO candidate_events(candidate_id, status, actor_id)
    SELECT id, 'new', ${admin} FROM candidate
  )
  INSERT INTO work_events(item_id, actor_id, kind, value, source_id, position, related_id)
  SELECT ${recall}, ${admin}, 'assessment', 'candidate', b.recalled_set_id, 1, c.id
  FROM batch b CROSS JOIN candidate c
  RETURNING related_id AS id`,
  })()

  const searchIndex = yield* SearchIndex.pipe(Effect.provide(Search.adapters))

  for (const candidate of candidates) {
    yield* searchIndex.candidate(candidate.id)
  }

  yield* sql`WITH report AS (INSERT INTO app_reports(submission_id,category,text,page_url,client_version,status,editor_reply)
 VALUES(uuidv7(),'bug','Licznik pokazuje zero po zakończeniu sesji.','https://app.inzynierpro.pl/pisemny','web','resolved','Poprawiliśmy licznik. Dziękujemy za zgłoszenie.')
 RETURNING id)
INSERT INTO work_sources(item_id,type,source_id) SELECT ${app},'app_report',id FROM report`
  yield* sql`INSERT INTO work_events(item_id,actor_id,kind,source_id,value) SELECT item_id,${admin},'attached',source_id,type
 FROM work_sources
 WHERE item_id IN (${question},${recall},${app})`
  yield* sql`INSERT INTO work_events(item_id,actor_id,kind,value,related_id)
 VALUES(${merged},${admin},'merged','out',${task}),(${task},${admin},'merged','in',${merged}),(${app},${admin},'status','done',NULL),(${question},${admin},'status','in_progress',NULL),(${dismissed},${admin},'status','dismissed',NULL)`
})

export const seedWorkItems = Effect.fn('Seed.WorkItems.seedWorkItems')(function* (admin: UserId) {
  const sql = yield* SqlClient.SqlClient
  const { revisionId } = publishedQuestionFix

  yield* seedWorkItemExamples(admin)
  yield* sql`
    WITH linked AS (
      INSERT INTO work_item_fixes (item_id, revision_id, linked_at)
      SELECT w.id, r.id, now()
      FROM work_items w
      JOIN work_targets t ON t.item_id = w.id AND t.type = ${writtenQuestionRevision}
      JOIN question_revisions r ON r.question_id = t.target_id
      WHERE w.id = ${question}
        AND w.status IN (${workStatusOpen}, ${workStatusInProgress})
        AND r.id = ${revisionId}
        AND r.published_at IS NULL
      ON CONFLICT DO NOTHING
      RETURNING item_id, revision_id
    )
    INSERT INTO work_events (item_id, actor_id, kind, value, related_id)
    SELECT item_id, ${admin}, ${workEventFix}, ${writtenQuestionRevision}, revision_id
    FROM linked`
})

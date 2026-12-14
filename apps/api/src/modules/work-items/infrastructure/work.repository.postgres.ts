import { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import {
  WorkKind,
  WorkStatus,
  WorkItemId,
  workEventAssessment,
} from '@inzpro/domain/modules/work-items/work-item'
import { Array as Arr, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'

import { WorkError } from '../application/errors.js'
import { WorkRepository } from '../application/work.repository.js'

const Item = Schema.Struct({ id: WorkItemId, status: WorkStatus, kind: WorkKind })

const Source = Schema.Union([
  Schema.Struct({ type: Schema.Literal('question_report'), id: QuestionReportId }),
  Schema.Struct({ type: Schema.Literal('app_report'), id: AppReportId }),
  Schema.Struct({ type: Schema.Literal('recalled_question_set'), id: RecalledQuestionSetId }),
])

const writeError = Effect.mapError((cause: WorkError['cause']) => new WorkError({ cause }))

export const WorkRepositoryLive = Layer.effect(
  WorkRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    return WorkRepository.of({
      create: Effect.fn('WorkRepository.create')(({ title, description, priority }) =>
        sql`INSERT INTO work_items(kind,title,description,priority) VALUES('task',${title},${description},${priority}) RETURNING id`.pipe(
          Effect.flatMap(
            Schema.decodeUnknownEffect(Schema.Tuple([Schema.Struct({ id: WorkItemId })])),
          ),
          Effect.map(([row]) => row.id),
          writeError,
        ),
      ),
      target: Effect.fn('WorkRepository.target')((id, type, targetId) =>
        sql`INSERT INTO work_targets SELECT ${id},type,question_id
 FROM editorial_revisions
 WHERE question_id=${targetId} AND type=${type} AND current
 ON CONFLICT DO NOTHING
 RETURNING target_id`.pipe(
          Effect.map(rows => rows.length === 1),
          writeError,
        ),
      ),
      move: Effect.fn('WorkRepository.move')((from, to, source) =>
        sql`UPDATE work_sources SET item_id=${to} WHERE item_id=${from} AND source_id=${source.id} AND type=${source.type}`.pipe(
          Effect.asVoid,
          writeError,
        ),
      ),
      merge: Effect.fn('WorkRepository.merge')(function* (from, to) {
        yield* sql`INSERT INTO work_targets SELECT ${to},type,target_id FROM work_targets WHERE item_id=${from} ON CONFLICT DO NOTHING`
        yield* sql`UPDATE work_items SET status='merged',merged_into=${to} WHERE id=${from}`
      }, writeError),
      detach: Effect.fn('WorkRepository.detach')((id, source) =>
        sql`DELETE FROM work_sources WHERE item_id=${id} AND source_id=${source.id} AND type=${source.type}`.pipe(
          Effect.asVoid,
          writeError,
        ),
      ),
      assess: Effect.fn('WorkRepository.assess')(
        ({ sourceId, position, assessment, questionId: question }) => {
          const questionId = Option.getOrNull(question)

          return sql`INSERT INTO work_assessments(source_id,position,assessment,question_id) SELECT recalled_question_set_id,position,${assessment},${questionId}
 FROM recalled_questions
 WHERE recalled_question_set_id=${sourceId} AND position=${position} AND (${questionId}::uuid IS NULL OR EXISTS(SELECT 1
 FROM editorial_revisions
 WHERE question_id=${questionId} AND current))
 ON CONFLICT(source_id,position) DO UPDATE SET assessment=excluded.assessment,question_id=excluded.question_id
 RETURNING source_id`.pipe(
            Effect.map(rows => rows.length === 1),
            writeError,
          )
        },
      ),
      lockIdentities: Effect.fn('WorkRepository.lockIdentities')(id =>
        sql`SELECT pg_advisory_xact_lock(hashtextextended(target_id::text,0))
 FROM work_targets
 WHERE item_id=${id}
 ORDER BY target_id`.pipe(Effect.asVoid, writeError),
      ),
      hasActiveSuccessor: Effect.fn('WorkRepository.hasActiveSuccessor')(id =>
        sql`SELECT 1
 FROM work_targets original
 JOIN work_targets other USING(type,target_id)
 JOIN work_items w ON w.id=other.item_id
 WHERE original.item_id=${id} AND other.item_id<>${id} AND w.kind='question_issue' AND w.status IN ('open','in_progress')
 LIMIT 1`.pipe(
          Effect.map(rows => rows.length > 0),
          writeError,
        ),
      ),
      lock: Effect.fn('WorkRepository.lock')(function* (id) {
        const rows =
          yield* sql`SELECT id,kind,status FROM work_items WHERE id=${id} LIMIT 1 FOR UPDATE`.pipe(
            Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Item))),
          )

        const sources =
          yield* sql`SELECT type,source_id AS id FROM work_sources WHERE item_id=${id} ORDER BY source_id`.pipe(
            Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Source))),
          )

        const targets = yield* sql`SELECT DISTINCT type FROM work_targets WHERE item_id=${id}`.pipe(
          Effect.flatMap(
            Schema.decodeUnknownEffect(
              Schema.Array(Schema.Struct({ type: QuestionContentRevisionKind })),
            ),
          ),
        )

        return Option.map(Arr.head(rows), row => ({
          ...row,
          sources,
          targetTypes: targets.map(target => target.type),
        }))
      }, writeError),
      record: Effect.fn('WorkRepository.record')(function* (actor, id, event) {
        const {
          kind,
          value = null,
          sourceId = null,
          relatedId: related = null,
          position = null,
          assigneeId: assignee = Option.none(),
        } = event

        const relatedId =
          event.kind === workEventAssessment ? Option.getOrNull(event.questionId) : related

        const assigneeId = Option.getOrNull(assignee)

        yield* sql`UPDATE work_items SET updated_at=now() WHERE id=${id}`
        yield* sql`INSERT INTO work_events(item_id,actor_id,kind,value,source_id,related_id,position,assignee_id)
 VALUES(${id},${actor},${kind},${value},${sourceId},${relatedId},${position},${assigneeId})`
      }, writeError),
      assign: Effect.fn('WorkRepository.assign')((id, assignee) => {
        const user = Option.getOrNull(assignee)

        return sql`UPDATE work_items SET assignee_id=${user} WHERE id=${id}`.pipe(
          Effect.asVoid,
          writeError,
        )
      }),
      prioritize: Effect.fn('WorkRepository.prioritize')((id, priority) =>
        sql`UPDATE work_items SET priority=${priority} WHERE id=${id}`.pipe(
          Effect.asVoid,
          writeError,
        ),
      ),
      transition: Effect.fn('WorkRepository.transition')((id, status) =>
        sql`UPDATE work_items SET status=${status} WHERE id=${id}`.pipe(Effect.asVoid, writeError),
      ),
    })
  }),
)

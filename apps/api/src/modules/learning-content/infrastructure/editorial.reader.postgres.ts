import { Uuid } from '@inzpro/domain/common/id'
import { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { AnyRichContent, plainText } from '@inzpro/rich-content/rich-content'
import { Array as Arr, Effect, Schema, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { makeOffsetPaginator } from '~api/lib/offset-pagination.js'

import { EditorialReader } from '../application/editorial.reader.js'
import { LearningContentReadError } from '../application/errors.js'

const Body = Schema.Struct({
  questionId: Uuid,
  questionText: Schema.NullOr(Schema.String),
  oralBody: Schema.NullOr(AnyRichContent),
  type: QuestionContentRevisionKind,
})

const Revision = Schema.Struct({
  ...Body.fields,
  revisionId: Uuid,
  current: Schema.Boolean,
  solution: AnyRichContent,
})

const Answer = Schema.Struct({ revisionId: Uuid, text: Schema.String, correct: Schema.Boolean })

const name = (row: typeof Body.Type) =>
  row.oralBody ? plainText(row.oralBody) : (row.questionText ?? '')

export const EditorialReaderLive = Layer.effect(
  EditorialReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const paginate = makeOffsetPaginator(sql, {
      columns: { id: sql`question_id` },
      defaultColumn: 'id',
      uniqueColumn: sql`type`,
    })

    return EditorialReader.of({
      search: Effect.fn('EditorialReader.search')(
        function* (filter) {
          const term = filter.search.trim()

          const from = sql`FROM editorial_revisions
 WHERE current AND (position(lower(${term}) in lower(coalesce(question_text,oral_body::text)))>0 OR question_id::text=${term})`

          return yield* paginate(filter, {
            count: sql`SELECT count(*)::int AS total ${from}`,
            select: ({ orderBy, limit, offset }) =>
              sql`SELECT question_id,type,question_text,oral_body ${from} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`.pipe(
                Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Body))),
                Effect.map(rows =>
                  rows.map(row => ({ id: row.questionId, type: row.type, name: name(row) })),
                ),
              ),
          })
        },
        Effect.mapError(cause => new LearningContentReadError({ cause })),
      ),
      previews: Effect.fn('EditorialReader.previews')(
        function* (ids, targets) {
          if (!ids.length && !targets.length) {
            return []
          }

          const byId = Arr.isReadonlyArrayNonEmpty(ids)
            ? sql`revision_id IN ${sql.in(ids)}`
            : sql`FALSE`

          const byTarget = Arr.isReadonlyArrayNonEmpty(targets)
            ? sql`current AND question_id IN ${sql.in(targets)}`
            : sql`FALSE`

          const revisions =
            yield* sql`SELECT question_id,revision_id,type,question_text,oral_body,coalesce(current,false) AS current,solution
 FROM editorial_revisions
 WHERE ${byId} OR (${byTarget})`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Revision))),
            )

          const revisionIds = revisions.map(row => row.revisionId)

          if (!Arr.isReadonlyArrayNonEmpty(revisionIds)) {
            return []
          }

          const answers =
            yield* sql`SELECT question_revision_id AS revision_id,text,is_correct AS correct
 FROM question_answers
 WHERE question_revision_id IN ${sql.in(revisionIds)}
 UNION ALL SELECT knowledge_check_revision_id,text,is_correct
 FROM oral_knowledge_check_options
 WHERE knowledge_check_revision_id IN ${sql.in(revisionIds)}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(Answer))),
            )

          return revisions.map(row => ({
            revisionId: row.revisionId,
            questionId: row.questionId,
            questionText: name(row),
            current: row.current,
            oralBody: Option.fromNullOr(row.oralBody),
            solution: row.solution,
            answers: answers.filter(a => a.revisionId === row.revisionId),
          }))
        },
        Effect.mapError(cause => new LearningContentReadError({ cause })),
      ),
    })
  }),
)

import { Uuid } from '@inzpro/domain/common/id'
import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { AnyRichContent, plainText } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Match, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { LearningContentReadError } from '~api/modules/learning-content/application/errors.js'
import { QuestionContentRevisionReader } from '~api/modules/learning-content/application/question-content-revision.reader.js'
import type { QuestionContentRevision } from '~api/modules/learning-content/domain/question-content-revision.model.js'

const TextRow = Schema.Struct({ revisionId: Uuid, text: Schema.String })

const OralBodyRow = Schema.Struct({ revisionId: Uuid, body: AnyRichContent })

const revisionIdsOf = (
  revisions: ReadonlyArray<QuestionContentRevision>,
  kind: QuestionContentRevision['kind'],
) => revisions.flatMap(revision => (revision.kind === kind ? [revision.revisionId] : []))

export const QuestionContentRevisionReaderLive = Layer.effect(
  QuestionContentRevisionReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const publishedOnPath = (pathId: QualificationPathId, revision: QuestionContentRevision) =>
      Match.value(revision).pipe(
        Match.when(
          { kind: writtenQuestionRevision },
          ({ revisionId }) =>
            sql`SELECT 1 FROM question_revisions r JOIN path_questions pq ON pq.question_id=r.question_id WHERE r.id=${revisionId} AND pq.qualification_path_id=${pathId} AND r.published_at IS NOT NULL LIMIT 1`,
        ),
        Match.when(
          { kind: oralQuestionRevision },
          ({ revisionId }) =>
            sql`SELECT 1 FROM oral_revisions r JOIN path_oral_questions pq ON pq.question_id=r.question_id WHERE r.id=${revisionId} AND pq.qualification_path_id=${pathId} AND r.published_at IS NOT NULL LIMIT 1`,
        ),
        Match.when(
          { kind: knowledgeCheckRevision },
          ({ revisionId }) =>
            sql`SELECT 1 FROM oral_knowledge_check_revisions r JOIN path_oral_questions pq ON pq.question_id=r.question_id WHERE r.id=${revisionId} AND pq.qualification_path_id=${pathId} AND r.published_at IS NOT NULL LIMIT 1`,
        ),
        Match.exhaustive,
      )

    const decodeTexts = Schema.decodeUnknownEffect(Schema.Array(TextRow))

    return QuestionContentRevisionReader.of({
      isPublishedOnPath: Effect.fn('QuestionContentRevisionReader.isPublishedOnPath')(
        function* (pathId, revision) {
          const rows = yield* publishedOnPath(pathId, revision)

          return rows.length > 0
        },
        Effect.catchTags({
          SqlError: cause => Effect.fail(new LearningContentReadError({ cause })),
        }),
      ),
      texts: Effect.fn('QuestionContentRevisionReader.texts')(
        function* (revisions) {
          const writtenIds = revisionIdsOf(revisions, writtenQuestionRevision)
          const oralIds = revisionIdsOf(revisions, oralQuestionRevision)
          const checkIds = revisionIdsOf(revisions, knowledgeCheckRevision)

          const written =
            writtenIds.length === 0
              ? []
              : yield* sql`SELECT id AS revision_id,body AS text FROM question_revisions WHERE id IN ${sql.in(writtenIds)}`.pipe(
                  Effect.flatMap(decodeTexts),
                )

          const checks =
            checkIds.length === 0
              ? []
              : yield* sql`SELECT id AS revision_id,prompt AS text FROM oral_knowledge_check_revisions WHERE id IN ${sql.in(checkIds)}`.pipe(
                  Effect.flatMap(decodeTexts),
                )

          const oral =
            oralIds.length === 0
              ? []
              : yield* sql`SELECT id AS revision_id,body FROM oral_revisions WHERE id IN ${sql.in(oralIds)}`.pipe(
                  Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(OralBodyRow))),
                )

          return [
            ...written,
            ...checks,
            ...oral.map(row => ({ revisionId: row.revisionId, text: plainText(row.body) })),
          ]
        },
        Effect.catchTags({
          SqlError: cause => Effect.fail(new LearningContentReadError({ cause })),
          SchemaError: cause => Effect.fail(new LearningContentReadError({ cause })),
        }),
      ),
    })
  }),
)

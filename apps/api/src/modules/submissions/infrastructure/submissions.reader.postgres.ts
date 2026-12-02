import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  QuestionContentRevisionKind,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  QuestionReportComment,
  QuestionReportId,
  QuestionReportKind,
  QuestionReportLocation,
} from '@inzpro/domain/modules/submissions/question-report'
import { EditorReply, SubmissionStatus } from '@inzpro/domain/modules/submissions/submission'
import { Effect, Layer, Match, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { makeCursorPaginator, mapCursorPage } from '~api/lib/cursor-pagination.js'
import type { QuestionContentRevision } from '~api/modules/learning-content/domain/question-content-revision.model.js'
import { SubmissionsReadError } from '~api/modules/submissions/application/errors.js'
import { SubmissionsReader } from '~api/modules/submissions/application/submissions.reader.js'
import type { QuestionReport } from '~api/modules/submissions/domain/question-report.model.js'

const QuestionReportRow = Schema.Struct({
  id: QuestionReportId,
  qualificationPathId: QualificationPathId,
  targetKind: QuestionContentRevisionKind,
  targetRevisionId: Uuid,
  kind: QuestionReportKind,
  comment: Schema.NullOr(QuestionReportComment),
  location: QuestionReportLocation,
  status: SubmissionStatus,
  editorReply: Schema.NullOr(EditorReply),
  createdAt: DateTimeUtc,
})

const targetOf = (row: typeof QuestionReportRow.Type): QuestionContentRevision =>
  Match.value(row.targetKind).pipe(
    Match.when(writtenQuestionRevision, (): QuestionContentRevision => ({
      kind: writtenQuestionRevision,
      revisionId: QuestionRevisionId.make(row.targetRevisionId),
    })),
    Match.when(oralQuestionRevision, (): QuestionContentRevision => ({
      kind: oralQuestionRevision,
      revisionId: OralRevisionId.make(row.targetRevisionId),
    })),
    Match.when(knowledgeCheckRevision, (): QuestionContentRevision => ({
      kind: knowledgeCheckRevision,
      revisionId: OralKnowledgeCheckRevisionId.make(row.targetRevisionId),
    })),
    Match.exhaustive,
  )

const questionReportFromRow = (row: typeof QuestionReportRow.Type): QuestionReport => ({
  id: row.id,
  qualificationPathId: row.qualificationPathId,
  target: targetOf(row),
  kind: row.kind,
  comment: Option.fromNullOr(row.comment),
  location: row.location,
  status: row.status,
  editorReply: Option.fromNullOr(row.editorReply),
  createdAt: row.createdAt,
})

export const SubmissionsReaderLive = Layer.effect(
  SubmissionsReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const submissionsPage = makeCursorPaginator(
      sql,
      Schema.Struct({ createdAt: DateTimeUtc, id: QuestionReportId }),
      [
        ['createdAt', sql`created_at`, 'desc'],
        ['id', sql`id`, 'desc'],
      ],
    )

    return SubmissionsReader.of({
      mySubmissions: Effect.fn('SubmissionsReader.mySubmissions')(
        function* (userId, request) {
          const page = yield* submissionsPage(
            request,
            window =>
              sql`SELECT id,qualification_path_id,target_revision_id,kind,comment,location,status,editor_reply,created_at,
 CASE WHEN question_revision_id IS NOT NULL THEN ${writtenQuestionRevision} WHEN oral_revision_id IS NOT NULL THEN ${oralQuestionRevision} ELSE ${knowledgeCheckRevision} END AS target_kind
 FROM question_reports WHERE user_id=${userId} AND ${window.after} ORDER BY ${window.orderBy} LIMIT ${window.limit}`.pipe(
                Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(QuestionReportRow))),
              ),
            row => ({ createdAt: row.createdAt, id: row.id }),
          )

          return mapCursorPage(page, questionReportFromRow)
        },
        Effect.catchTags({
          SqlError: cause => Effect.fail(new SubmissionsReadError({ cause })),
          SchemaError: cause => Effect.fail(new SubmissionsReadError({ cause })),
        }),
      ),
    })
  }),
)

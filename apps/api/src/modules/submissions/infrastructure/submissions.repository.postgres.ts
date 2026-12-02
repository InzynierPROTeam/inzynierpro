import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import { receivedSubmission } from '@inzpro/domain/modules/submissions/submission'
import { Array as Arr, DateTime, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import type { QuestionContentRevision } from '~api/modules/learning-content/domain/question-content-revision.model.js'
import { SubmissionsWriteError } from '~api/modules/submissions/application/errors.js'
import { SubmissionsRepository } from '~api/modules/submissions/application/submissions.repository.js'
import type { QuestionReport } from '~api/modules/submissions/domain/question-report.model.js'
import type { RecalledQuestionSet } from '~api/modules/submissions/domain/recalled-question-set.model.js'

const InsertedRow = Schema.Struct({ id: QuestionReportId })

type RecalledQuestionInsert = {
  readonly recalledQuestionSetId: RecalledQuestionSetId
  readonly position: number
  readonly text: string
  readonly wordingCertainty: string
  readonly note: string | null
  readonly createdAt: string
}

const InsertedSetRow = Schema.Tuple([Schema.Struct({ id: RecalledQuestionSetId })])

const revisionIdFor = (target: QuestionContentRevision, kind: QuestionContentRevision['kind']) =>
  target.kind === kind ? target.revisionId : null

export const SubmissionsRepositoryLive = Layer.effect(
  SubmissionsRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    return SubmissionsRepository.of({
      addQuestionReport: Effect.fn('SubmissionsRepository.addQuestionReport')(
        function* (userId, pathId, report, createdAt) {
          const questionRevisionId = revisionIdFor(report.target, writtenQuestionRevision)
          const oralRevisionId = revisionIdFor(report.target, oralQuestionRevision)
          const knowledgeCheckRevisionId = revisionIdFor(report.target, knowledgeCheckRevision)
          const comment = Option.getOrNull(report.comment)
          const locationId = Option.getOrNull(report.locationId)
          const createdAtIso = DateTime.formatIso(createdAt)

          const inserted =
            yield* sql`INSERT INTO question_reports (user_id,qualification_path_id,question_revision_id,oral_revision_id,knowledge_check_revision_id,kind,comment,location,location_id,client_version,created_at) VALUES (${userId},${pathId},${questionRevisionId},${oralRevisionId},${knowledgeCheckRevisionId},${report.kind},${comment},${report.location},${locationId},${report.clientVersion},${createdAtIso})
 ON CONFLICT (user_id,target_revision_id,kind) WHERE status IN ('received','in_review') DO NOTHING RETURNING id`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(InsertedRow))),
            )

          return Option.map(Arr.head(inserted), ({ id }): QuestionReport => ({
            id,
            qualificationPathId: pathId,
            target: report.target,
            kind: report.kind,
            comment: report.comment,
            location: report.location,
            status: receivedSubmission,
            editorReply: Option.none(),
            createdAt,
          }))
        },
        Effect.mapError(cause => new SubmissionsWriteError({ cause })),
      ),
      addRecalledQuestionSet: Effect.fn('SubmissionsRepository.addRecalledQuestionSet')(
        function* (userId, pathId, { context, items }, createdAt) {
          const districtChamberId = Option.getOrNull(context.districtChamberId)
          const examDate = Option.getOrNull(Option.map(context.examDate, DateTime.formatIso))
          const createdAtIso = DateTime.formatIso(createdAt)

          const [{ id }] =
            yield* sql`INSERT INTO recalled_question_sets (user_id,qualification_path_id,exam_session_id,district_chamber_id,exam_part,exam_date,created_at) VALUES (${userId},${pathId},${context.examSessionId},${districtChamberId},${context.examPart},${examDate},${createdAtIso}) RETURNING id`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(InsertedSetRow)),
            )

          const rows: ReadonlyArray<RecalledQuestionInsert> = items.map((item, index) => ({
            recalledQuestionSetId: id,
            position: index + 1,
            text: item.text,
            wordingCertainty: item.wordingCertainty,
            note: Option.getOrNull(item.note),
            createdAt: createdAtIso,
          }))

          if (Arr.isReadonlyArrayNonEmpty(rows)) {
            yield* sql`INSERT INTO recalled_questions ${sql.insert(rows)}`
          }

          const added: RecalledQuestionSet = {
            id,
            qualificationPathId: pathId,
            context,
            items,
            status: receivedSubmission,
            editorReply: Option.none(),
            createdAt,
          }

          return added
        },
        Effect.mapError(cause => new SubmissionsWriteError({ cause })),
      ),
      changeQuestionReportStatus: Effect.fn('SubmissionsRepository.changeQuestionReportStatus')(
        function* (id, status, editorReply) {
          const reply = Option.getOrNull(editorReply)
          yield* sql`UPDATE question_reports SET status=${status},editor_reply=${reply} WHERE id=${id}`
        },
        Effect.mapError(cause => new SubmissionsWriteError({ cause })),
      ),
    })
  }),
)

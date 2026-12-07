import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { AppReportId } from '@inzpro/domain/modules/submissions/app-report'
import {
  DeclaredExamResult,
  ExamDifficulty,
  ExamFeedbackOpinion,
  ExamFeedbackStep,
  ExamFeedbackSuggestions,
  NpsScore,
  PlatformUsefulness,
} from '@inzpro/domain/modules/submissions/exam-feedback'
import { QuestionReportId } from '@inzpro/domain/modules/submissions/question-report'
import { RecalledQuestionSetId } from '@inzpro/domain/modules/submissions/recalled-question-set'
import {
  appReportSubmission,
  questionReportSubmission,
  recalledQuestionSetSubmission,
  receivedSubmission,
  SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import { Array as Arr, DateTime, Effect, Layer, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import type { QuestionContentRevision } from '~api/modules/learning-content/domain/question-content-revision.model.js'
import { SubmissionsWriteError } from '~api/modules/submissions/application/errors.js'
import { SubmissionsRepository } from '~api/modules/submissions/application/submissions.repository.js'
import type { AppReport } from '~api/modules/submissions/domain/app-report.model.js'
import type { ExamFeedbackRecord } from '~api/modules/submissions/domain/exam-feedback.model.js'
import type { QuestionReport } from '~api/modules/submissions/domain/question-report.model.js'
import type { RecalledQuestionSet } from '~api/modules/submissions/domain/recalled-question-set.model.js'
import type { SubmissionReference } from '~api/modules/submissions/domain/submission.model.js'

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

const InsertedAppReportRow = Schema.Tuple([Schema.Struct({ id: AppReportId })])

const ExamFeedbackRow = Schema.Struct({
  examSessionId: ExamSessionId,
  examPart: ExamPart,
  declaredResult: Schema.NullOr(DeclaredExamResult),
  difficulty: Schema.NullOr(ExamDifficulty),
  usefulness: Schema.NullOr(PlatformUsefulness),
  npsScore: Schema.NullOr(NpsScore),
  opinion: Schema.NullOr(ExamFeedbackOpinion),
  opinionQuoteConsent: Schema.Boolean,
  suggestions: Schema.NullOr(ExamFeedbackSuggestions),
  nextStep: ExamFeedbackStep,
  isCompleted: Schema.Boolean,
  isDismissed: Schema.Boolean,
})

const examFeedbackFromRow = (row: typeof ExamFeedbackRow.Type): ExamFeedbackRecord => ({
  examSessionId: row.examSessionId,
  examPart: row.examPart,
  answers: {
    declaredResult: Option.fromNullOr(row.declaredResult),
    difficulty: Option.fromNullOr(row.difficulty),
    usefulness: Option.fromNullOr(row.usefulness),
    npsScore: Option.fromNullOr(row.npsScore),
    opinion: Option.fromNullOr(row.opinion),
    opinionQuoteConsent: row.opinionQuoteConsent,
    suggestions: Option.fromNullOr(row.suggestions),
  },
  nextStep: row.nextStep,
  isCompleted: row.isCompleted,
  isDismissed: row.isDismissed,
})

const SavedExamFeedbackRows = Schema.Tuple([ExamFeedbackRow])

const submissionTables = {
  [questionReportSubmission]: 'question_reports',
  [recalledQuestionSetSubmission]: 'recalled_question_sets',
  [appReportSubmission]: 'app_reports',
} satisfies Record<SubmissionReference['type'], string>

const LockedSubmissionRow = Schema.Struct({
  authorId: Schema.NullOr(UserId),
  status: SubmissionStatus,
})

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
      addAppReport: Effect.fn('SubmissionsRepository.addAppReport')(
        function* (userId, report, createdAt) {
          const createdAtIso = DateTime.formatIso(createdAt)

          const [{ id }] =
            yield* sql`INSERT INTO app_reports (user_id,category,text,page_url,client_version,created_at) VALUES (${userId},${report.category},${report.text},${report.pageUrl},${report.clientVersion},${createdAtIso}) RETURNING id`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(InsertedAppReportRow)),
            )

          const added: AppReport = {
            id,
            category: report.category,
            text: report.text,
            pageUrl: report.pageUrl,
            status: receivedSubmission,
            editorReply: Option.none(),
            createdAt,
          }

          return added
        },
        Effect.mapError(cause => new SubmissionsWriteError({ cause })),
      ),
      saveExamFeedbackAnswers: Effect.fn('SubmissionsRepository.saveExamFeedbackAnswers')(
        function* (userId, pathId, examSessionId, examPart, answers, progress) {
          const completedAt = Option.getOrNull(Option.map(progress.completedAt, DateTime.formatIso))
          const declaredResult = Option.getOrNull(answers.declaredResult)
          const difficulty = Option.getOrNull(answers.difficulty)
          const usefulness = Option.getOrNull(answers.usefulness)
          const npsScore = Option.getOrNull(answers.npsScore)
          const opinion = Option.getOrNull(answers.opinion)
          const suggestions = Option.getOrNull(answers.suggestions)

          const [saved] =
            yield* sql`INSERT INTO exam_feedback (user_id,qualification_path_id,exam_session_id,exam_part,declared_result,difficulty,usefulness,nps_score,opinion,opinion_quote_consent,suggestions,next_step,completed_at)
 VALUES (${userId},${pathId},${examSessionId},${examPart},${declaredResult},${difficulty},${usefulness},${npsScore},${opinion},${answers.opinionQuoteConsent},${suggestions},${progress.nextStep},${completedAt})
 ON CONFLICT (user_id,qualification_path_id,exam_session_id,exam_part) DO UPDATE SET declared_result=EXCLUDED.declared_result,difficulty=EXCLUDED.difficulty,usefulness=EXCLUDED.usefulness,nps_score=EXCLUDED.nps_score,opinion=EXCLUDED.opinion,opinion_quote_consent=EXCLUDED.opinion_quote_consent,suggestions=EXCLUDED.suggestions,next_step=EXCLUDED.next_step,completed_at=COALESCE(exam_feedback.completed_at,EXCLUDED.completed_at)
 RETURNING exam_session_id,exam_part,declared_result,difficulty,usefulness,nps_score,opinion,opinion_quote_consent,suggestions,next_step,completed_at IS NOT NULL AS is_completed,dismissed_at IS NOT NULL AS is_dismissed`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(SavedExamFeedbackRows)),
            )

          return examFeedbackFromRow(saved)
        },
        Effect.mapError(cause => new SubmissionsWriteError({ cause })),
      ),
      dismissExamFeedback: Effect.fn('SubmissionsRepository.dismissExamFeedback')(
        function* (userId, pathId, examSessionId, examPart, dismissedAt) {
          const dismissedAtIso = DateTime.formatIso(dismissedAt)

          const [dismissed] =
            yield* sql`INSERT INTO exam_feedback (user_id,qualification_path_id,exam_session_id,exam_part,dismissed_at)
 VALUES (${userId},${pathId},${examSessionId},${examPart},${dismissedAtIso})
 ON CONFLICT (user_id,qualification_path_id,exam_session_id,exam_part) DO UPDATE SET dismissed_at=COALESCE(exam_feedback.dismissed_at,EXCLUDED.dismissed_at)
 RETURNING exam_session_id,exam_part,declared_result,difficulty,usefulness,nps_score,opinion,opinion_quote_consent,suggestions,next_step,completed_at IS NOT NULL AS is_completed,dismissed_at IS NOT NULL AS is_dismissed`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(SavedExamFeedbackRows)),
            )

          return examFeedbackFromRow(dismissed)
        },
        Effect.mapError(cause => new SubmissionsWriteError({ cause })),
      ),
      lock: Effect.fn('SubmissionsRepository.lock')(
        function* (submission) {
          const table = sql(submissionTables[submission.type])

          const locked =
            yield* sql`SELECT user_id AS author_id,status FROM ${table} WHERE id=${submission.id} LIMIT 1 FOR UPDATE`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(LockedSubmissionRow))),
            )

          return Option.map(Arr.head(locked), row => ({
            authorId: Option.fromNullOr(row.authorId),
            status: row.status,
          }))
        },
        Effect.mapError(cause => new SubmissionsWriteError({ cause })),
      ),
      changeStatus: Effect.fn('SubmissionsRepository.changeStatus')(
        function* (submission, status, editorReply) {
          const table = sql(submissionTables[submission.type])
          const reply = Option.getOrNull(editorReply)

          yield* sql`UPDATE ${table} SET status=${status},editor_reply=${reply} WHERE id=${submission.id}`
        },
        Effect.mapError(cause => new SubmissionsWriteError({ cause })),
      ),
      deleteExamFeedback: Effect.fn('SubmissionsRepository.deleteExamFeedback')(
        function* (userId) {
          yield* sql`DELETE FROM exam_feedback WHERE user_id=${userId}`
        },
        Effect.mapError(cause => new SubmissionsWriteError({ cause })),
      ),
      anonymizeAuthor: Effect.fn('SubmissionsRepository.anonymizeAuthor')(
        function* (userId) {
          yield* sql`UPDATE question_reports SET user_id=NULL WHERE user_id=${userId}`
          yield* sql`UPDATE recalled_question_sets SET user_id=NULL WHERE user_id=${userId}`
          yield* sql`UPDATE app_reports SET user_id=NULL WHERE user_id=${userId}`
        },
        Effect.mapError(cause => new SubmissionsWriteError({ cause })),
      ),
    })
  }),
)

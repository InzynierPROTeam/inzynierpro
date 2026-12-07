import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Uuid } from '@inzpro/domain/common/id'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { OralKnowledgeCheckRevisionId } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import {
  knowledgeCheckRevision,
  oralQuestionRevision,
  QuestionContentRevisionKind,
  writtenQuestionRevision,
} from '@inzpro/domain/modules/learning-content/question-content-revision'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import { ExamPart, examPartValues } from '@inzpro/domain/modules/preparation/exam-access'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import {
  AppReportCategory,
  AppReportId,
  AppReportPageUrl,
  AppReportText,
} from '@inzpro/domain/modules/submissions/app-report'
import {
  DeclaredExamResult,
  ExamDifficulty,
  ExamFeedbackOpinion,
  ExamFeedbackStep,
  ExamFeedbackSuggestions,
  NpsScore,
  PlatformUsefulness,
} from '@inzpro/domain/modules/submissions/exam-feedback'
import {
  QuestionReportComment,
  QuestionReportId,
  QuestionReportKind,
  QuestionReportLocation,
} from '@inzpro/domain/modules/submissions/question-report'
import {
  RecalledQuestionNote,
  RecalledQuestionSetId,
  RecalledQuestionText,
  WordingCertainty,
} from '@inzpro/domain/modules/submissions/recalled-question-set'
import {
  appReportSubmission,
  EditorReply,
  questionReportSubmission,
  recalledQuestionSetSubmission,
  SubmissionStatus,
} from '@inzpro/domain/modules/submissions/submission'
import { Array as Arr, Effect, Layer, Match, Option, Schema } from 'effect'
import { SqlClient } from 'effect/sql'
import { makeCursorPaginator } from '~api/lib/cursor-pagination.js'
import type { QuestionContentRevision } from '~api/modules/learning-content/domain/question-content-revision.model.js'
import { SubmissionsReadError } from '~api/modules/submissions/application/errors.js'
import { SubmissionsReader } from '~api/modules/submissions/application/submissions.reader.js'
import type { AppReport } from '~api/modules/submissions/domain/app-report.model.js'
import type { ExamFeedbackRecord } from '~api/modules/submissions/domain/exam-feedback.model.js'
import type { QuestionReport } from '~api/modules/submissions/domain/question-report.model.js'
import type {
  RecalledQuestion,
  RecalledQuestionSet,
} from '~api/modules/submissions/domain/recalled-question-set.model.js'
import type { Submission } from '~api/modules/submissions/domain/submission.model.js'

const SubmissionPageRow = Schema.Struct({
  type: Schema.Literals([
    questionReportSubmission,
    recalledQuestionSetSubmission,
    appReportSubmission,
  ]),
  id: Uuid,
  createdAt: DateTimeUtc,
})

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

const RecalledQuestionSetRow = Schema.Struct({
  id: RecalledQuestionSetId,
  qualificationPathId: QualificationPathId,
  examSessionId: ExamSessionId,
  districtChamberId: Schema.NullOr(DistrictChamberId),
  examPart: ExamPart,
  examDate: Schema.NullOr(DateTimeUtc),
  status: SubmissionStatus,
  editorReply: Schema.NullOr(EditorReply),
  createdAt: DateTimeUtc,
})

const RecalledQuestionRow = Schema.Struct({
  recalledQuestionSetId: RecalledQuestionSetId,
  text: RecalledQuestionText,
  wordingCertainty: WordingCertainty,
  note: Schema.NullOr(RecalledQuestionNote),
})

const recalledQuestionSetFromRows = (
  row: typeof RecalledQuestionSetRow.Type,
  items: ReadonlyArray<typeof RecalledQuestionRow.Type>,
): RecalledQuestionSet => ({
  id: row.id,
  qualificationPathId: row.qualificationPathId,
  context: {
    examSessionId: row.examSessionId,
    districtChamberId: Option.fromNullOr(row.districtChamberId),
    examPart: row.examPart,
    examDate: Option.fromNullOr(row.examDate),
  },
  items: items.map((item): RecalledQuestion => ({
    text: item.text,
    wordingCertainty: item.wordingCertainty,
    note: Option.fromNullOr(item.note),
  })),
  status: row.status,
  editorReply: Option.fromNullOr(row.editorReply),
  createdAt: row.createdAt,
})

const AppReportRow = Schema.Struct({
  id: AppReportId,
  category: AppReportCategory,
  text: AppReportText,
  pageUrl: AppReportPageUrl,
  status: SubmissionStatus,
  editorReply: Schema.NullOr(EditorReply),
  createdAt: DateTimeUtc,
})

const appReportFromRow = (row: typeof AppReportRow.Type): AppReport => ({
  ...row,
  editorReply: Option.fromNullOr(row.editorReply),
})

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

const idsOfType = (
  rows: ReadonlyArray<typeof SubmissionPageRow.Type>,
  type: typeof SubmissionPageRow.Type.type,
) => rows.flatMap(row => (row.type === type ? [row.id] : []))

export const SubmissionsReaderLive = Layer.effect(
  SubmissionsReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient

    const submissionsPage = makeCursorPaginator(
      sql,
      Schema.Struct({ createdAt: DateTimeUtc, id: Uuid }),
      [
        ['createdAt', sql`created_at`, 'desc'],
        ['id', sql`id`, 'desc'],
      ],
    )

    const questionReports = (ids: ReadonlyArray<string>) =>
      ids.length === 0
        ? Effect.succeed([])
        : sql`SELECT id,qualification_path_id,target_revision_id,kind,comment,location,status,editor_reply,created_at,
 CASE WHEN question_revision_id IS NOT NULL THEN ${writtenQuestionRevision} WHEN oral_revision_id IS NOT NULL THEN ${oralQuestionRevision} ELSE ${knowledgeCheckRevision} END AS target_kind
 FROM question_reports WHERE id IN ${sql.in(ids)}`.pipe(
            Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(QuestionReportRow))),
            Effect.map(rows => rows.map(questionReportFromRow)),
          )

    const recalledQuestionSets = Effect.fnUntraced(function* (ids: ReadonlyArray<string>) {
      if (ids.length === 0) {
        return []
      }

      const sets =
        yield* sql`SELECT id,qualification_path_id,exam_session_id,district_chamber_id,exam_part,exam_date,status,editor_reply,created_at
 FROM recalled_question_sets WHERE id IN ${sql.in(ids)}`.pipe(
          Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(RecalledQuestionSetRow))),
        )

      const items =
        yield* sql`SELECT recalled_question_set_id,text,wording_certainty,note FROM recalled_questions
 WHERE recalled_question_set_id IN ${sql.in(ids)} ORDER BY recalled_question_set_id,position`.pipe(
          Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(RecalledQuestionRow))),
        )

      const itemsBySet = Arr.groupBy(items, item => item.recalledQuestionSetId)

      return sets.map(set => recalledQuestionSetFromRows(set, itemsBySet[set.id] ?? []))
    })

    const appReports = (ids: ReadonlyArray<string>) =>
      ids.length === 0
        ? Effect.succeed([])
        : sql`SELECT id,category,text,page_url,status,editor_reply,created_at FROM app_reports WHERE id IN ${sql.in(ids)}`.pipe(
            Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(AppReportRow))),
            Effect.map(rows => rows.map(appReportFromRow)),
          )

    return SubmissionsReader.of({
      mySubmissions: Effect.fn('SubmissionsReader.mySubmissions')(
        function* (userId, request) {
          const page = yield* submissionsPage(
            request,
            window =>
              sql`SELECT type,id,created_at FROM (
 SELECT ${questionReportSubmission}::text AS type,id,created_at FROM question_reports WHERE user_id=${userId}
 UNION ALL SELECT ${recalledQuestionSetSubmission}::text AS type,id,created_at FROM recalled_question_sets WHERE user_id=${userId}
 UNION ALL SELECT ${appReportSubmission}::text AS type,id,created_at FROM app_reports WHERE user_id=${userId}
 ) submissions WHERE ${window.after} ORDER BY ${window.orderBy} LIMIT ${window.limit}`.pipe(
                Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(SubmissionPageRow))),
              ),
            row => ({ createdAt: row.createdAt, id: row.id }),
          )

          const reports = yield* questionReports(idsOfType(page.data, questionReportSubmission))

          const sets = yield* recalledQuestionSets(
            idsOfType(page.data, recalledQuestionSetSubmission),
          )

          const appReportsOnPage = yield* appReports(idsOfType(page.data, appReportSubmission))

          const reportById = new Map<string, QuestionReport>(
            reports.map(report => [report.id, report]),
          )

          const setById = new Map<string, RecalledQuestionSet>(sets.map(set => [set.id, set]))

          const appReportById = new Map<string, AppReport>(
            appReportsOnPage.map(report => [report.id, report]),
          )

          return {
            ...page,
            data: page.data.flatMap(row =>
              Option.toArray(
                Match.value(row.type).pipe(
                  Match.when(questionReportSubmission, () =>
                    Option.map(
                      Option.fromUndefinedOr(reportById.get(row.id)),
                      (report): Submission => ({ type: questionReportSubmission, report }),
                    ),
                  ),
                  Match.when(recalledQuestionSetSubmission, () =>
                    Option.map(Option.fromUndefinedOr(setById.get(row.id)), (set): Submission => ({
                      type: recalledQuestionSetSubmission,
                      set,
                    })),
                  ),
                  Match.when(appReportSubmission, () =>
                    Option.map(
                      Option.fromUndefinedOr(appReportById.get(row.id)),
                      (report): Submission => ({ type: appReportSubmission, report }),
                    ),
                  ),
                  Match.exhaustive,
                ),
              ),
            ),
          }
        },
        Effect.catchTags({
          SqlError: cause => Effect.fail(new SubmissionsReadError({ cause })),
          SchemaError: cause => Effect.fail(new SubmissionsReadError({ cause })),
        }),
      ),
      examFeedback: Effect.fn('SubmissionsReader.examFeedback')(
        function* (userId, pathId, examSessionId) {
          const rows =
            yield* sql`SELECT exam_session_id,exam_part,declared_result,difficulty,usefulness,nps_score,opinion,opinion_quote_consent,suggestions,next_step,completed_at IS NOT NULL AS is_completed,dismissed_at IS NOT NULL AS is_dismissed
 FROM exam_feedback WHERE user_id=${userId} AND qualification_path_id=${pathId} AND exam_session_id=${examSessionId} LIMIT ${examPartValues.length}`.pipe(
              Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(ExamFeedbackRow))),
            )

          return rows.map(examFeedbackFromRow)
        },
        Effect.mapError(cause => new SubmissionsReadError({ cause })),
      ),
    })
  }),
)

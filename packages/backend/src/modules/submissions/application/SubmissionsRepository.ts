import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type { EditorReply, SubmissionStatus } from '@inzpro/domain/modules/submissions/submission'
import { Context, type DateTime, type Effect, type Option } from 'effect'
import type { AppReport, NewAppReport } from '~backend/modules/submissions/domain/AppReportModel.js'
import type {
  ExamFeedbackAnswers,
  ExamFeedbackProgress,
  ExamFeedbackRecord,
} from '~backend/modules/submissions/domain/ExamFeedbackModel.js'
import type {
  NewQuestionReport,
  QuestionReport,
} from '~backend/modules/submissions/domain/QuestionReportModel.js'
import type {
  NewRecalledQuestionSet,
  RecalledQuestionSet,
} from '~backend/modules/submissions/domain/RecalledQuestionSetModel.js'
import type {
  LockedSubmission,
  SubmissionReceipt,
  SubmissionReference,
} from '~backend/modules/submissions/domain/SubmissionModel.js'

import type { SubmissionsWriteError } from './Errors.js'

export class SubmissionsRepository extends Context.Service<
  SubmissionsRepository,
  {
    readonly addQuestionReport: (
      userId: UserId,
      pathId: QualificationPathId,
      report: NewQuestionReport,
      receipt: SubmissionReceipt,
    ) => Effect.Effect<Option.Option<QuestionReport>, SubmissionsWriteError>
    readonly addRecalledQuestionSet: (
      userId: UserId,
      pathId: QualificationPathId,
      recalledSet: NewRecalledQuestionSet,
      receipt: SubmissionReceipt,
    ) => Effect.Effect<RecalledQuestionSet, SubmissionsWriteError>
    readonly addAppReport: (
      userId: UserId,
      report: NewAppReport,
      receipt: SubmissionReceipt,
    ) => Effect.Effect<AppReport, SubmissionsWriteError>
    readonly saveExamFeedbackAnswers: (
      userId: UserId,
      pathId: QualificationPathId,
      examSessionId: ExamSessionId,
      examPart: ExamPart,
      answers: ExamFeedbackAnswers,
      progress: ExamFeedbackProgress,
    ) => Effect.Effect<ExamFeedbackRecord, SubmissionsWriteError>
    readonly dismissExamFeedback: (
      userId: UserId,
      pathId: QualificationPathId,
      examSessionId: ExamSessionId,
      examPart: ExamPart,
      dismissedAt: DateTime.Utc,
    ) => Effect.Effect<ExamFeedbackRecord, SubmissionsWriteError>
    readonly lock: (
      submission: SubmissionReference,
    ) => Effect.Effect<Option.Option<LockedSubmission>, SubmissionsWriteError>
    readonly changeStatus: (
      submission: SubmissionReference,
      status: SubmissionStatus,
      editorReply: Option.Option<EditorReply>,
    ) => Effect.Effect<void, SubmissionsWriteError>
    readonly deleteExamFeedback: (userId: UserId) => Effect.Effect<void, SubmissionsWriteError>
    readonly anonymizeAuthor: (userId: UserId) => Effect.Effect<void, SubmissionsWriteError>
  }
>()('api/modules/submissions/SubmissionsRepository') {}

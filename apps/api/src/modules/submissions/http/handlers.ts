import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Layer } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~api/lib/cursor-pagination.js'
import { invalidCursor } from '~api/lib/invalid-cursor.js'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
  type RateLimitPolicy,
} from '~api/lib/rate-limit.js'
import { failTransaction, TransactionLive } from '~api/lib/transaction.js'
import { failExamCalendarRead } from '~api/modules/exam-calendar/http/errors.js'
import { ExamCalendarReaderLive } from '~api/modules/exam-calendar/infrastructure/exam-calendar.reader.postgres.js'
import { failLearningContentRead } from '~api/modules/learning-content/http/errors.js'
import { QuestionContentRevisionReaderLive } from '~api/modules/learning-content/infrastructure/question-content-revision.reader.postgres.js'
import { failXpRead, failXpWrite } from '~api/modules/learning-xp/http/errors.js'
import { toLearningRewardsDto } from '~api/modules/learning-xp/http/mappers.js'
import {
  failPreparationRead,
  failPreparationWrite,
  pathAccessDenied,
} from '~api/modules/preparation/http/errors.js'
import { PreparationReaderLive } from '~api/modules/preparation/infrastructure/preparation.reader.postgres.js'
import { PreparationRepositoryLive } from '~api/modules/preparation/infrastructure/preparation.repository.postgres.js'
import { dismissExamFeedback } from '~api/modules/submissions/application/dismiss-exam-feedback.command.js'
import { getExamFeedback } from '~api/modules/submissions/application/exam-feedback.query.js'
import { getMySubmissions } from '~api/modules/submissions/application/my-submissions.query.js'
import { reportQuestion } from '~api/modules/submissions/application/report-question.command.js'
import { saveExamFeedback } from '~api/modules/submissions/application/save-exam-feedback.command.js'
import { submitAppReport } from '~api/modules/submissions/application/submit-app-report.command.js'
import { submitRecalledQuestionSet } from '~api/modules/submissions/application/submit-recalled-question-set.command.js'
import { SubmissionsReaderLive } from '~api/modules/submissions/infrastructure/submissions.reader.postgres.js'
import { SubmissionsRepositoryLive } from '~api/modules/submissions/infrastructure/submissions.repository.postgres.js'

import {
  examFeedbackSessionNotCurrent,
  failSubmissionsRead,
  failSubmissionsWrite,
  questionAlreadyReported,
  questionReportCommentRequired,
  questionReportTargetNotFound,
  recalledQuestionSetContextInvalid,
} from './errors.js'
import {
  fromExamFeedbackAnswersDto,
  fromReportQuestionPayload,
  fromSubmitRecalledQuestionSetPayload,
  toAppReportSubmissionDto,
  toExamFeedbackDto,
  toMySubmissionDto,
  toQuestionReportSubmissionDto,
  toRecalledQuestionSetSubmissionDto,
} from './mappers.js'

const questionReportLimit: RateLimitPolicy = {
  name: 'question-report',
  limit: 30,
  window: '1 day',
  whenStoreUnavailable: 'reject',
}

const recalledQuestionSetLimit: RateLimitPolicy = {
  name: 'recalled-question-set',
  limit: 5,
  window: '1 day',
  whenStoreUnavailable: 'reject',
}

const appReportLimit: RateLimitPolicy = {
  name: 'app-report',
  limit: 10,
  window: '1 day',
  whenStoreUnavailable: 'reject',
}

export const SubmissionsLive = HttpApiBuilder.group(Api, 'Submissions', handlers =>
  handlers
    .handle('ReportQuestion', ({ params, payload }) =>
      limitByUser(questionReportLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            reportQuestion(user.id, params.qualificationPathId, fromReportQuestionPayload(payload)),
          ),
        ),
        Effect.map(toQuestionReportSubmissionDto),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          LearningContentReadError: failLearningContentRead,
          SubmissionsWriteError: failSubmissionsWrite,
          PathPermissionDenied: () => pathAccessDenied,
          QuestionReportCommentRequired: () => questionReportCommentRequired,
          QuestionReportTargetNotFound: () => questionReportTargetNotFound,
          TransactionError: failTransaction,
          QuestionAlreadyReported: () => questionAlreadyReported,
        }),
      ),
    )
    .handle('SubmitRecalledQuestionSet', ({ params, payload }) =>
      limitByUser(recalledQuestionSetLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            submitRecalledQuestionSet(
              user.id,
              params.qualificationPathId,
              fromSubmitRecalledQuestionSetPayload(payload),
            ),
          ),
        ),
        Effect.map(toRecalledQuestionSetSubmissionDto),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          ExamCalendarReadError: failExamCalendarRead,
          SubmissionsWriteError: failSubmissionsWrite,
          TransactionError: failTransaction,
          RecalledQuestionSetSessionMissing: failSubmissionsRead,
          PathPermissionDenied: () => pathAccessDenied,
          RecalledQuestionSetContextInvalid: () => recalledQuestionSetContextInvalid,
        }),
      ),
    )
    .handle('SubmitAppReport', ({ payload }) =>
      limitByUser(appReportLimit).pipe(
        Effect.andThen(Effect.flatMap(CurrentUser, user => submitAppReport(user.id, payload))),
        Effect.map(toAppReportSubmissionDto),
        Effect.catchTags({
          TransactionError: failTransaction,
          SubmissionsWriteError: failSubmissionsWrite,
        }),
      ),
    )
    .handle('GetMySubmissions', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(Effect.flatMap(CurrentUser, user => getMySubmissions(user.id, query))),
        Effect.map(page => mapCursorPage(page, toMySubmissionDto)),
        Effect.catchTags({
          SubmissionsReadError: failSubmissionsRead,
          RecalledQuestionSetSessionMissing: failSubmissionsRead,
          ExamCalendarReadError: failExamCalendarRead,
          LearningContentReadError: failLearningContentRead,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetExamFeedback', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user => getExamFeedback(user.id, params.qualificationPathId)),
        ),
        Effect.map(parts => ({ parts: parts.map(toExamFeedbackDto) })),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          SubmissionsReadError: failSubmissionsRead,
          PathPermissionDenied: () => pathAccessDenied,
        }),
      ),
    )
    .handle('SaveExamFeedback', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            saveExamFeedback(
              user.id,
              params.qualificationPathId,
              payload.examSessionId,
              params.examPart,
              payload.step,
              fromExamFeedbackAnswersDto(payload.answers),
            ),
          ),
        ),
        Effect.map(({ feedback, rewards }) => ({
          ...toExamFeedbackDto(feedback),
          rewards: toLearningRewardsDto(rewards),
        })),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          SubmissionsWriteError: failSubmissionsWrite,
          PreparationWriteError: failPreparationWrite,
          TransactionError: failTransaction,
          XpWriteError: failXpWrite,
          XpReadError: failXpRead,
          NotificationsWriteError: failSubmissionsWrite,
          PathPermissionDenied: () => pathAccessDenied,
          ExamFeedbackSessionNotCurrent: () => examFeedbackSessionNotCurrent,
        }),
      ),
    )
    .handle('DismissExamFeedback', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            dismissExamFeedback(
              user.id,
              params.qualificationPathId,
              payload.examSessionId,
              params.examPart,
            ),
          ),
        ),
        Effect.map(toExamFeedbackDto),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          SubmissionsWriteError: failSubmissionsWrite,
          PathPermissionDenied: () => pathAccessDenied,
          ExamFeedbackSessionNotCurrent: () => examFeedbackSessionNotCurrent,
        }),
      ),
    ),
)

export const SubmissionsRequestServices = Layer.mergeAll(
  ExamCalendarReaderLive,
  PreparationReaderLive,
  PreparationRepositoryLive,
  QuestionContentRevisionReaderLive,
  SubmissionsReaderLive,
  SubmissionsRepositoryLive,
  TransactionLive,
)

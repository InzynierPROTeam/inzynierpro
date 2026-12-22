import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { toLearningRewardsDto } from '~backend/modules/learning-xp/http/Mappers.js'
import { pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { reportQuestion } from '~backend/modules/submission-processing/application/ReportQuestionCommand.js'
import { submitAppReport } from '~backend/modules/submission-processing/application/SubmitAppReportCommand.js'
import { submitRecalledQuestionSet } from '~backend/modules/submission-processing/application/SubmitRecalledQuestionSetCommand.js'
import { dismissExamFeedback } from '~backend/modules/submissions/application/DismissExamFeedbackCommand.js'
import { getExamFeedback } from '~backend/modules/submissions/application/ExamFeedbackQuery.js'
import { getMySubmissions } from '~backend/modules/submissions/application/MySubmissionsQuery.js'
import { saveExamFeedback } from '~backend/modules/submissions/application/SaveExamFeedbackCommand.js'
import {
  examFeedbackSessionNotCurrent,
  questionAlreadyReported,
  questionReportCommentRequired,
  questionReportTargetNotFound,
  recalledQuestionSetContextInvalid,
} from '~backend/modules/submissions/http/Errors.js'
import {
  fromExamFeedbackAnswersDto,
  fromReportQuestionPayload,
  fromSubmitRecalledQuestionSetPayload,
  toAppReportSubmissionDto,
  toExamFeedbackDto,
  toMySubmissionDto,
  toQuestionReportSubmissionDto,
  toRecalledQuestionSetSubmissionDto,
} from '~backend/modules/submissions/http/Mappers.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
  type RateLimitPolicy,
} from '~backend/runtime/http/RateLimit.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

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

export const layer = HttpApiBuilder.group(ServerApi, 'Submissions', handlers =>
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
          PathPermissionDenied: () => pathAccessDenied,
          QuestionReportCommentRequired: () => questionReportCommentRequired,
          QuestionReportTargetNotFound: () => questionReportTargetNotFound,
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
          PathPermissionDenied: () => pathAccessDenied,
          RecalledQuestionSetContextInvalid: () => recalledQuestionSetContextInvalid,
        }),
      ),
    )
    .handle('SubmitAppReport', ({ payload }) =>
      limitByUser(appReportLimit).pipe(
        Effect.andThen(Effect.flatMap(CurrentUser, user => submitAppReport(user.id, payload))),
        Effect.map(toAppReportSubmissionDto),
      ),
    )
    .handle('GetMySubmissions', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(Effect.flatMap(CurrentUser, user => getMySubmissions(user.id, query))),
        Effect.map(page => mapCursorPage(page, toMySubmissionDto)),
        Effect.catchTags({ InvalidCursor: () => invalidCursor }),
      ),
    )
    .handle('GetExamFeedback', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user => getExamFeedback(user.id, params.qualificationPathId)),
        ),
        Effect.map(parts => ({ parts: parts.map(toExamFeedbackDto) })),
        Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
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
          PathPermissionDenied: () => pathAccessDenied,
          ExamFeedbackSessionNotCurrent: () => examFeedbackSessionNotCurrent,
        }),
      ),
    ),
)

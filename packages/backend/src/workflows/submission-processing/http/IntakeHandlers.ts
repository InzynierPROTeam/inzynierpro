import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import {
  QuestionAlreadyReported,
  QuestionReportCommentRequired,
  QuestionReportTargetNotFound,
  RecalledQuestionSetContextInvalid,
  SubmissionIdReused,
} from '@inzpro/api-contracts/modules/submissions/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import * as SharedResponseMapper from '~backend/modules/submissions/http/SharedResponseMapper.js'
import { limitByUser, type RateLimitPolicy } from '~backend/runtime/http/RateLimit.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as ReportQuestionCommand from '../application/ReportQuestionCommand.js'
import * as SubmitAppReportCommand from '../application/SubmitAppReportCommand.js'
import * as SubmitRecalledQuestionSetCommand from '../application/SubmitRecalledQuestionSetCommand.js'
import * as IntakeRequestMapper from './IntakeRequestMapper.js'

const questionReportQuota: RateLimitPolicy = {
  name: 'question-report',
  limit: 30,
  window: '1 day',
  whenStoreUnavailable: 'reject',
}

const recalledQuestionSetQuota: RateLimitPolicy = {
  name: 'recalled-question-set',
  limit: 5,
  window: '1 day',
  whenStoreUnavailable: 'reject',
}

const appReportQuota: RateLimitPolicy = {
  name: 'app-report',
  limit: 10,
  window: '1 day',
  whenStoreUnavailable: 'reject',
}

export const layer = HttpApiBuilder.group(ServerApi, 'SubmissionIntake', handlers =>
  handlers
    .handle('ReportQuestion', ({ params, payload }) =>
      limitByUser(questionReportQuota).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            ReportQuestionCommand.execute({
              userId: user.id,
              pathId: params.qualificationPathId,
              report: IntakeRequestMapper.fromReportQuestionPayload(payload),
            }),
          ),
        ),
        Effect.map(SharedResponseMapper.toQuestionReportSubmissionResponse),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          QuestionReportCommentRequired: () => Effect.fail(new QuestionReportCommentRequired()),
          QuestionReportTargetNotFound: () => Effect.fail(new QuestionReportTargetNotFound()),
          QuestionAlreadyReported: () => Effect.fail(new QuestionAlreadyReported()),
        }),
      ),
    )
    .handle('SubmitRecalledQuestionSet', ({ params, payload }) =>
      limitByUser(recalledQuestionSetQuota).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            SubmitRecalledQuestionSetCommand.execute({
              userId: user.id,
              pathId: params.qualificationPathId,
              set: IntakeRequestMapper.fromSubmitRecalledQuestionSetPayload(payload),
            }),
          ),
        ),
        Effect.map(SharedResponseMapper.toRecalledQuestionSetSubmissionResponse),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          RecalledQuestionSetContextInvalid: () =>
            Effect.fail(new RecalledQuestionSetContextInvalid()),
          SubmissionIdReused: () => Effect.fail(new SubmissionIdReused()),
        }),
      ),
    )
    .handle('SubmitAppReport', ({ payload }) =>
      limitByUser(appReportQuota).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            SubmitAppReportCommand.execute({ userId: user.id, report: payload }),
          ),
        ),
        Effect.map(SharedResponseMapper.toAppReportSubmissionResponse),
        Effect.catchTags({
          SubmissionIdReused: () => Effect.fail(new SubmissionIdReused()),
        }),
      ),
    ),
)

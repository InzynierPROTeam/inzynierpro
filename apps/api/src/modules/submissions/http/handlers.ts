import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Layer } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~api/lib/cursor-pagination.js'
import { invalidCursor } from '~api/lib/invalid-cursor.js'
import { accountReadLimit, limitByUser } from '~api/lib/rate-limit.js'
import { failLearningContentRead } from '~api/modules/learning-content/http/errors.js'
import { QuestionContentRevisionReaderLive } from '~api/modules/learning-content/infrastructure/question-content-revision.reader.postgres.js'
import { failPreparationRead, pathAccessDenied } from '~api/modules/preparation/http/errors.js'
import { PreparationReaderLive } from '~api/modules/preparation/infrastructure/preparation.reader.postgres.js'
import { getMySubmissions } from '~api/modules/submissions/application/my-submissions.query.js'
import { reportQuestion } from '~api/modules/submissions/application/report-question.command.js'
import { SubmissionsReaderLive } from '~api/modules/submissions/infrastructure/submissions.reader.postgres.js'
import { SubmissionsRepositoryLive } from '~api/modules/submissions/infrastructure/submissions.repository.postgres.js'

import {
  failSubmissionsRead,
  failSubmissionsWrite,
  questionAlreadyReported,
  questionReportCommentRequired,
  questionReportTargetNotFound,
} from './errors.js'
import { fromReportQuestionPayload, toQuestionReportSubmissionDto } from './mappers.js'

export const SubmissionsLive = HttpApiBuilder.group(Api, 'Submissions', handlers =>
  handlers
    .handle('ReportQuestion', ({ params, payload }) =>
      limitByUser({
        name: 'question-report',
        limit: 30,
        window: '1 day',
        whenStoreUnavailable: 'reject',
      }).pipe(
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
          QuestionAlreadyReported: () => questionAlreadyReported,
        }),
      ),
    )
    .handle('GetMySubmissions', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(Effect.flatMap(CurrentUser, user => getMySubmissions(user.id, query))),
        Effect.map(page => mapCursorPage(page, toQuestionReportSubmissionDto)),
        Effect.catchTags({
          SubmissionsReadError: failSubmissionsRead,
          LearningContentReadError: failLearningContentRead,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    ),
)

export const SubmissionsRequestServices = Layer.mergeAll(
  PreparationReaderLive,
  QuestionContentRevisionReaderLive,
  SubmissionsReaderLive,
  SubmissionsRepositoryLive,
)

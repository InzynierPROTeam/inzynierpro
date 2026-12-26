import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { ExamFeedbackSessionNotCurrent } from '@inzpro/api-contracts/modules/submissions/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import * as SharedResponseMapper from '~backend/modules/gamification/http/SharedResponseMapper.js'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as DismissExamFeedbackCommand from '../application/DismissExamFeedbackCommand.js'
import * as GetExamFeedbackQuery from '../application/GetExamFeedbackQuery.js'
import * as GetMySubmissionsQuery from '../application/GetMySubmissionsQuery.js'
import * as SaveExamFeedbackCommand from '../application/SaveExamFeedbackCommand.js'
import * as SubmissionRequestMapper from './SubmissionRequestMapper.js'
import * as SubmissionResponseMapper from './SubmissionResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'Submissions', handlers =>
  handlers
    .handle('GetMySubmissions', ({ query }) =>
      Effect.flatMap(CurrentUser, user =>
        GetMySubmissionsQuery.execute({ userId: user.id, page: query }),
      ).pipe(
        Effect.map(page => mapCursorPage(page, SubmissionResponseMapper.toMySubmissionResponse)),
        Effect.catchTags({ InvalidCursor: () => invalidCursor }),
      ),
    )
    .handle('GetExamFeedback', ({ params }) =>
      Effect.flatMap(CurrentUser, user =>
        GetExamFeedbackQuery.execute({ userId: user.id, pathId: params.qualificationPathId }),
      ).pipe(
        Effect.map(parts => ({
          parts: parts.map(SubmissionResponseMapper.toExamFeedbackResponse),
        })),
        Effect.catchTags({ PathPermissionDenied: () => Effect.fail(new PathAccessDenied()) }),
      ),
    )
    .handle('SaveExamFeedback', ({ params, payload }) =>
      Effect.flatMap(CurrentUser, user =>
        SaveExamFeedbackCommand.execute({
          userId: user.id,
          pathId: params.qualificationPathId,
          examSessionId: payload.examSessionId,
          examPart: params.examPart,
          step: payload.step,
          answers: SubmissionRequestMapper.fromExamFeedbackAnswersPayload(payload.answers),
        }),
      ).pipe(
        Effect.map(({ feedback, rewards }) => ({
          ...SubmissionResponseMapper.toExamFeedbackResponse(feedback),
          rewards: SharedResponseMapper.toResponse(rewards),
        })),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          ExamFeedbackSessionNotCurrent: () => Effect.fail(new ExamFeedbackSessionNotCurrent()),
        }),
      ),
    )
    .handle('DismissExamFeedback', ({ params, payload }) =>
      Effect.flatMap(CurrentUser, user =>
        DismissExamFeedbackCommand.execute({
          userId: user.id,
          pathId: params.qualificationPathId,
          examSessionId: payload.examSessionId,
          examPart: params.examPart,
        }),
      ).pipe(
        Effect.map(SubmissionResponseMapper.toExamFeedbackResponse),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          ExamFeedbackSessionNotCurrent: () => Effect.fail(new ExamFeedbackSessionNotCurrent()),
        }),
      ),
    ),
)

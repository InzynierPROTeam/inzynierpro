import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import type { CursorPage } from '~backend/database/CursorPagination.js'
import { withContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import {
  type WithQuestionReferences,
  withWrittenQuestionReferences,
} from '~backend/modules/learning-content/application/QuestionReferencesProjection.js'
import { questionReferenceContents } from '~backend/modules/learning-content/http/Mappers.js'
import { abandonAttempt } from '~backend/modules/mock-exams/application/AbandonAttemptCommand.js'
import { getAttemptQuestion } from '~backend/modules/mock-exams/application/AttemptQuestionQuery.js'
import {
  expireAttemptBeforeRead,
  expireUnfinishedAttemptBeforeRead,
} from '~backend/modules/mock-exams/application/ExpireAttemptCommand.js'
import { finishAttempt } from '~backend/modules/mock-exams/application/FinishAttemptCommand.js'
import { flagAttemptQuestion } from '~backend/modules/mock-exams/application/FlagAttemptQuestionCommand.js'
import { getLatestMockExamAttempt } from '~backend/modules/mock-exams/application/LatestMockExamAttemptQuery.js'
import { getMockExamAttempt } from '~backend/modules/mock-exams/application/MockExamAttemptQuery.js'
import { getMockExamPreview } from '~backend/modules/mock-exams/application/MockExamPreviewQuery.js'
import { MockExamReader } from '~backend/modules/mock-exams/application/MockExamReader.js'
import { pauseAttempt } from '~backend/modules/mock-exams/application/PauseAttemptCommand.js'
import { resumeAttempt } from '~backend/modules/mock-exams/application/ResumeAttemptCommand.js'
import { saveAttemptAnswer } from '~backend/modules/mock-exams/application/SaveAttemptAnswerCommand.js'
import {
  startAttempt,
  startRetry,
} from '~backend/modules/mock-exams/application/StartAttemptCommand.js'
import type { AttemptReviewQuestion } from '~backend/modules/mock-exams/domain/MockExamAttemptModel.js'
import {
  attemptQuestionConflict,
  attemptQuestionNotFound,
  attemptQuestionWithdrawn,
  invalidAttemptAnswer,
  mockExamAttemptNotInProgress,
  mockExamAttemptPaused,
  mockExamRetryUnavailable,
  mockExamUnavailable,
} from '~backend/modules/mock-exams/http/Errors.js'
import {
  toMockExamPageDto,
  toAttemptSummaryDto,
  toAttemptReviewQuestionDto,
} from '~backend/modules/mock-exams/http/Mappers.js'
import {
  toAttemptQuestionDto,
  toMockExamAttemptResponse,
  toFinishMockExamAttemptResponse,
  toNullableMockExamAttemptResponse,
  toMockExamPreviewDto,
} from '~backend/modules/mock-exams/http/Mappers.js'
import { pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
} from '~backend/runtime/http/RateLimit.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

const signedAttemptReviewPage = withContentAssetAddresses(
  (page: CursorPage<WithQuestionReferences<AttemptReviewQuestion>>) =>
    page.data.flatMap(({ question, references }) => [
      question.explanation,
      ...questionReferenceContents(references),
    ]),
  (page, addresses) =>
    toMockExamPageDto(page, question => toAttemptReviewQuestionDto(question, addresses)),
)

const attemptReviewPageDto =
  (pathId: QualificationPathId) => (page: CursorPage<AttemptReviewQuestion>) =>
    Effect.forEach(page.data, withWrittenQuestionReferences(pathId)).pipe(
      Effect.flatMap(data => signedAttemptReviewPage({ ...page, data })),
    )

export const layer = HttpApiBuilder.group(ServerApi, 'MockExams', handlers =>
  handlers
    .handle('FinishMockExamAttempt', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            finishAttempt(user.id, params.qualificationPathId, params.attemptId),
          ),
        ),
        Effect.flatMap(toFinishMockExamAttemptResponse),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          MockExamAttemptNotInProgress: () => mockExamAttemptNotInProgress,
        }),
      ),
    )
    .handle('AbandonMockExamAttempt', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            abandonAttempt(user.id, params.qualificationPathId, params.attemptId),
          ),
        ),
        Effect.flatMap(toNullableMockExamAttemptResponse),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          MockExamAttemptNotInProgress: () => mockExamAttemptNotInProgress,
        }),
      ),
    )
    .handle('PauseMockExamAttempt', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            pauseAttempt(user.id, params.qualificationPathId, params.attemptId),
          ),
        ),
        Effect.flatMap(toNullableMockExamAttemptResponse),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          MockExamAttemptNotInProgress: () => mockExamAttemptNotInProgress,
        }),
      ),
    )
    .handle('ResumeMockExamAttempt', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            resumeAttempt(user.id, params.qualificationPathId, params.attemptId),
          ),
        ),
        Effect.flatMap(toNullableMockExamAttemptResponse),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          MockExamAttemptNotInProgress: () => mockExamAttemptNotInProgress,
        }),
      ),
    )
    .handle('GetMockExamHistory', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.gen(function* () {
            const user = yield* CurrentUser
            yield* expireUnfinishedAttemptBeforeRead(user.id, params.qualificationPathId)
            const mockExamReader = yield* MockExamReader

            return toMockExamPageDto(
              yield* mockExamReader.history(user.id, params.qualificationPathId, query),
              toAttemptSummaryDto,
            )
          }),
        ),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetAttemptReview', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.gen(function* () {
            const user = yield* CurrentUser
            yield* expireAttemptBeforeRead(user.id, params.qualificationPathId, params.attemptId)
            const mockExamReader = yield* MockExamReader

            return yield* attemptReviewPageDto(params.qualificationPathId)(
              yield* mockExamReader.review(
                user.id,
                params.qualificationPathId,
                params.attemptId,
                query,
              ),
            )
          }),
        ),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetMockExamPreview', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            expireUnfinishedAttemptBeforeRead(user.id, params.qualificationPathId).pipe(
              Effect.andThen(getMockExamPreview(user.id, params.qualificationPathId)),
            ),
          ),
        ),
        Effect.map(toMockExamPreviewDto),
        Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
      ),
    )
    .handle('StartMockExamAttempt', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user => startAttempt(user.id, params.qualificationPathId)),
        ),
        Effect.flatMap(toMockExamAttemptResponse),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          MockExamUnavailable: mockExamUnavailable,
        }),
      ),
    )
    .handle('RetryMockExamAttempt', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            startRetry(user.id, params.qualificationPathId, params.attemptId),
          ),
        ),
        Effect.flatMap(toMockExamAttemptResponse),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          MockExamRetryUnavailable: mockExamRetryUnavailable,
        }),
      ),
    )
    .handle('GetMockExamAttempt', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            expireAttemptBeforeRead(user.id, params.qualificationPathId, params.attemptId).pipe(
              Effect.andThen(
                getMockExamAttempt(user.id, params.qualificationPathId, params.attemptId),
              ),
            ),
          ),
        ),
        Effect.flatMap(toNullableMockExamAttemptResponse),
        Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
      ),
    )
    .handle('GetLatestMockExamAttempt', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            expireUnfinishedAttemptBeforeRead(user.id, params.qualificationPathId).pipe(
              Effect.andThen(getLatestMockExamAttempt(user.id, params.qualificationPathId)),
            ),
          ),
        ),
        Effect.flatMap(toNullableMockExamAttemptResponse),
        Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
      ),
    )
    .handle('GetAttemptQuestion', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            expireAttemptBeforeRead(user.id, params.qualificationPathId, params.attemptId).pipe(
              Effect.andThen(
                getAttemptQuestion(
                  user.id,
                  params.qualificationPathId,
                  params.attemptId,
                  params.position,
                ),
              ),
            ),
          ),
        ),
        Effect.map(Option.map(toAttemptQuestionDto)),
        Effect.map(Option.getOrNull),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          MockExamAttemptPaused: () => mockExamAttemptPaused,
        }),
      ),
    )
    .handle('SaveAttemptAnswer', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            saveAttemptAnswer(
              user.id,
              params.qualificationPathId,
              params.attemptId,
              params.position,
              payload,
            ),
          ),
        ),
        Effect.map(toAttemptQuestionDto),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          AttemptQuestionNotFound: () => attemptQuestionNotFound,
          MockExamAttemptNotInProgress: () => mockExamAttemptNotInProgress,
          MockExamAttemptPaused: () => mockExamAttemptPaused,
          AttemptQuestionWithdrawn: () => attemptQuestionWithdrawn,
          InvalidAttemptAnswer: () => invalidAttemptAnswer,
          AttemptQuestionConflict: attemptQuestionConflict,
        }),
      ),
    )
    .handle('FlagAttemptQuestion', ({ params, payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            flagAttemptQuestion(
              user.id,
              params.qualificationPathId,
              params.attemptId,
              params.position,
              payload,
            ),
          ),
        ),
        Effect.map(toAttemptQuestionDto),
        Effect.catchTags({
          PathPermissionDenied: () => pathAccessDenied,
          AttemptQuestionNotFound: () => attemptQuestionNotFound,
          MockExamAttemptNotInProgress: () => mockExamAttemptNotInProgress,
          MockExamAttemptPaused: () => mockExamAttemptPaused,
          AttemptQuestionConflict: attemptQuestionConflict,
        }),
      ),
    ),
)

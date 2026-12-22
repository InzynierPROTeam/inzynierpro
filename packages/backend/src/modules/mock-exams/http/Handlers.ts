import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import type { CursorPage } from '~backend/database/CursorPagination.js'
import { failTransaction } from '~backend/database/Transaction.js'
import { failUserLock } from '~backend/modules/identity/http/Errors.js'
import { withContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import {
  type WithQuestionReferences,
  withWrittenQuestionReferences,
} from '~backend/modules/learning-content/application/QuestionReferencesProjection.js'
import { failLearningContentRead } from '~backend/modules/learning-content/http/Errors.js'
import { questionReferenceContents } from '~backend/modules/learning-content/http/Mappers.js'
import { failXpRead, failXpWrite } from '~backend/modules/learning-xp/http/Errors.js'
import { failStudyRead, failStudyWrite } from '~backend/modules/learning/http/Errors.js'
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
  failMissingMockExamAttempt,
  failMockExamRead,
  failMockExamWrite,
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
import { failNotificationsWrite } from '~backend/modules/notifications/http/Errors.js'
import {
  failPreparationRead,
  failPreparationWrite,
  pathAccessDenied,
} from '~backend/modules/preparation/http/Errors.js'
import { failStreakRead, failStreakWrite } from '~backend/modules/streak/http/Errors.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
} from '~backend/runtime/http/RateLimit.js'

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

export const layer = HttpApiBuilder.group(Api, 'MockExams', handlers =>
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
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          MockExamReadError: failMockExamRead,
          MockExamWriteError: failMockExamWrite,
          MockExamAttemptNotInProgress: () => mockExamAttemptNotInProgress,
          TransactionError: failTransaction,
          UserLockError: failUserLock,
          StudyReadError: failStudyRead,
          StudyWriteError: failStudyWrite,
          StreakReadError: failStreakRead,
          StreakWriteError: failStreakWrite,
          XpReadError: failXpRead,
          XpWriteError: failXpWrite,
          NotificationsWriteError: failNotificationsWrite,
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
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          MockExamReadError: failMockExamRead,
          MockExamWriteError: failMockExamWrite,
          MockExamAttemptNotInProgress: () => mockExamAttemptNotInProgress,
          TransactionError: failTransaction,
          UserLockError: failUserLock,
          StudyReadError: failStudyRead,
          StudyWriteError: failStudyWrite,
          StreakReadError: failStreakRead,
          StreakWriteError: failStreakWrite,
          XpReadError: failXpRead,
          XpWriteError: failXpWrite,
          NotificationsWriteError: failNotificationsWrite,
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
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          MockExamReadError: failMockExamRead,
          MockExamWriteError: failMockExamWrite,
          MockExamAttemptNotInProgress: () => mockExamAttemptNotInProgress,
          TransactionError: failTransaction,
          PreparationWriteError: failPreparationWrite,
          UserLockError: failUserLock,
          StudyReadError: failStudyRead,
          StudyWriteError: failStudyWrite,
          StreakReadError: failStreakRead,
          StreakWriteError: failStreakWrite,
          XpReadError: failXpRead,
          XpWriteError: failXpWrite,
          NotificationsWriteError: failNotificationsWrite,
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
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          MockExamReadError: failMockExamRead,
          MockExamWriteError: failMockExamWrite,
          MockExamAttemptNotInProgress: () => mockExamAttemptNotInProgress,
          TransactionError: failTransaction,
          PreparationWriteError: failPreparationWrite,
          UserLockError: failUserLock,
          StudyReadError: failStudyRead,
          StudyWriteError: failStudyWrite,
          StreakReadError: failStreakRead,
          StreakWriteError: failStreakWrite,
          XpReadError: failXpRead,
          XpWriteError: failXpWrite,
          NotificationsWriteError: failNotificationsWrite,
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
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          MockExamReadError: failMockExamRead,
          MockExamWriteError: failMockExamWrite,
          TransactionError: failTransaction,
          InvalidCursor: () => invalidCursor,
          UserLockError: failUserLock,
          StudyReadError: failStudyRead,
          StudyWriteError: failStudyWrite,
          StreakReadError: failStreakRead,
          StreakWriteError: failStreakWrite,
          XpReadError: failXpRead,
          XpWriteError: failXpWrite,
          NotificationsWriteError: failNotificationsWrite,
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
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          MockExamReadError: failMockExamRead,
          LearningContentReadError: failLearningContentRead,
          MockExamWriteError: failMockExamWrite,
          TransactionError: failTransaction,
          InvalidCursor: () => invalidCursor,
          UserLockError: failUserLock,
          StudyReadError: failStudyRead,
          StudyWriteError: failStudyWrite,
          StreakReadError: failStreakRead,
          StreakWriteError: failStreakWrite,
          XpReadError: failXpRead,
          XpWriteError: failXpWrite,
          NotificationsWriteError: failNotificationsWrite,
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
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          MockExamReadError: failMockExamRead,
          MockExamWriteError: failMockExamWrite,
          TransactionError: failTransaction,
          UserLockError: failUserLock,
          StudyReadError: failStudyRead,
          StudyWriteError: failStudyWrite,
          StreakReadError: failStreakRead,
          StreakWriteError: failStreakWrite,
          XpReadError: failXpRead,
          XpWriteError: failXpWrite,
          NotificationsWriteError: failNotificationsWrite,
        }),
      ),
    )
    .handle('StartMockExamAttempt', ({ params }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user => startAttempt(user.id, params.qualificationPathId)),
        ),
        Effect.flatMap(toMockExamAttemptResponse),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          UserLockError: failUserLock,
          PathPermissionDenied: () => pathAccessDenied,
          MockExamReadError: failMockExamRead,
          MockExamWriteError: failMockExamWrite,
          MockExamUnavailable: mockExamUnavailable,
          MockExamAttemptNotFound: failMissingMockExamAttempt,
          TransactionError: failTransaction,
          StudyReadError: failStudyRead,
          StudyWriteError: failStudyWrite,
          StreakReadError: failStreakRead,
          StreakWriteError: failStreakWrite,
          XpReadError: failXpRead,
          XpWriteError: failXpWrite,
          NotificationsWriteError: failNotificationsWrite,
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
          PreparationReadError: failPreparationRead,
          UserLockError: failUserLock,
          PathPermissionDenied: () => pathAccessDenied,
          MockExamReadError: failMockExamRead,
          MockExamWriteError: failMockExamWrite,
          MockExamRetryUnavailable: mockExamRetryUnavailable,
          MockExamAttemptNotFound: failMissingMockExamAttempt,
          TransactionError: failTransaction,
          StudyReadError: failStudyRead,
          StudyWriteError: failStudyWrite,
          StreakReadError: failStreakRead,
          StreakWriteError: failStreakWrite,
          XpReadError: failXpRead,
          XpWriteError: failXpWrite,
          NotificationsWriteError: failNotificationsWrite,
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
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          MockExamReadError: failMockExamRead,
          MockExamWriteError: failMockExamWrite,
          TransactionError: failTransaction,
          UserLockError: failUserLock,
          StudyReadError: failStudyRead,
          StudyWriteError: failStudyWrite,
          StreakReadError: failStreakRead,
          StreakWriteError: failStreakWrite,
          XpReadError: failXpRead,
          XpWriteError: failXpWrite,
          NotificationsWriteError: failNotificationsWrite,
        }),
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
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          MockExamReadError: failMockExamRead,
          MockExamWriteError: failMockExamWrite,
          TransactionError: failTransaction,
          UserLockError: failUserLock,
          StudyReadError: failStudyRead,
          StudyWriteError: failStudyWrite,
          StreakReadError: failStreakRead,
          StreakWriteError: failStreakWrite,
          XpReadError: failXpRead,
          XpWriteError: failXpWrite,
          NotificationsWriteError: failNotificationsWrite,
        }),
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
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          MockExamReadError: failMockExamRead,
          MockExamWriteError: failMockExamWrite,
          MockExamAttemptPaused: () => mockExamAttemptPaused,
          TransactionError: failTransaction,
          UserLockError: failUserLock,
          StudyReadError: failStudyRead,
          StudyWriteError: failStudyWrite,
          StreakReadError: failStreakRead,
          StreakWriteError: failStreakWrite,
          XpReadError: failXpRead,
          XpWriteError: failXpWrite,
          NotificationsWriteError: failNotificationsWrite,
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
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          MockExamReadError: failMockExamRead,
          MockExamWriteError: failMockExamWrite,
          AttemptQuestionNotFound: () => attemptQuestionNotFound,
          MockExamAttemptNotInProgress: () => mockExamAttemptNotInProgress,
          MockExamAttemptPaused: () => mockExamAttemptPaused,
          AttemptQuestionWithdrawn: () => attemptQuestionWithdrawn,
          InvalidAttemptAnswer: () => invalidAttemptAnswer,
          AttemptQuestionConflict: attemptQuestionConflict,
          TransactionError: failTransaction,
          PreparationWriteError: failPreparationWrite,
          UserLockError: failUserLock,
          StudyReadError: failStudyRead,
          StudyWriteError: failStudyWrite,
          StreakReadError: failStreakRead,
          StreakWriteError: failStreakWrite,
          XpReadError: failXpRead,
          XpWriteError: failXpWrite,
          NotificationsWriteError: failNotificationsWrite,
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
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          MockExamReadError: failMockExamRead,
          MockExamWriteError: failMockExamWrite,
          AttemptQuestionNotFound: () => attemptQuestionNotFound,
          MockExamAttemptNotInProgress: () => mockExamAttemptNotInProgress,
          MockExamAttemptPaused: () => mockExamAttemptPaused,
          AttemptQuestionConflict: attemptQuestionConflict,
          TransactionError: failTransaction,
          PreparationWriteError: failPreparationWrite,
          UserLockError: failUserLock,
          StudyReadError: failStudyRead,
          StudyWriteError: failStudyWrite,
          StreakReadError: failStreakRead,
          StreakWriteError: failStreakWrite,
          XpReadError: failXpRead,
          XpWriteError: failXpWrite,
          NotificationsWriteError: failNotificationsWrite,
        }),
      ),
    ),
)

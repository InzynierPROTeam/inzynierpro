import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { failTransaction } from '~backend/database/Transaction.js'
import { failUserLock } from '~backend/modules/identity/http/Errors.js'
import {
  withContentAssetAddresses,
  withPageContentAssetAddresses,
} from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import { failXpRead, failXpWrite } from '~backend/modules/learning-xp/http/Errors.js'
import { toLearningRewardsDto } from '~backend/modules/learning-xp/http/Mappers.js'
import {
  failStudyRead,
  failStudyWrite,
  studySessionNotFound,
} from '~backend/modules/learning/http/Errors.js'
import { failNotificationsWrite } from '~backend/modules/notifications/http/Errors.js'
import { answerOralQuizCheck } from '~backend/modules/oral-study/application/AnswerOralQuizCheckCommand.js'
import {
  getOralQuizChecks,
  getOralSessionQuizState,
} from '~backend/modules/oral-study/application/OralSessionQuizQuery.js'
import { startOralSessionQuiz } from '~backend/modules/oral-study/application/StartOralSessionQuizCommand.js'
import {
  invalidOralQuizSelection,
  oralQuizCheckAlreadyAnswered,
  oralQuizCheckNotFound,
  oralQuizCheckWithdrawn,
  oralQuizFormatUnsupported,
  oralQuizUnavailable,
} from '~backend/modules/oral-study/http/Errors.js'
import {
  revealedQuizCheckContents,
  toOralQuizCheckDto,
  toOralSessionQuizDto,
} from '~backend/modules/oral-study/http/Mappers.js'
import { failPreparationRead, pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { failStreakRead, failStreakWrite } from '~backend/modules/streak/http/Errors.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
} from '~backend/runtime/http/RateLimit.js'

const signedOralQuizCheckDto = withContentAssetAddresses(
  check => revealedQuizCheckContents([check]),
  toOralQuizCheckDto,
)

export const quizHandlers = {
  GetOralSessionQuiz: ({ params }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getOralSessionQuizState(user.id, params.qualificationPathId, params.sessionId),
        ),
      ),
      Effect.map(
        Option.match({
          onNone: () => null,
          onSome: ({ quiz, availableFormats }) => ({
            quiz: Option.match(quiz, { onNone: () => null, onSome: toOralSessionQuizDto }),
            availableFormats,
          }),
        }),
      ),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
      }),
    ),
  GetOralQuizChecks: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getOralQuizChecks(user.id, params.qualificationPathId, params.sessionId, query),
        ),
      ),
      Effect.flatMap(
        withPageContentAssetAddresses(
          check => revealedQuizCheckContents([check]),
          toOralQuizCheckDto,
        ),
      ),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  StartOralSessionQuiz: ({ params, payload }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          startOralSessionQuiz(
            user.id,
            params.qualificationPathId,
            params.sessionId,
            payload.formats,
          ),
        ),
      ),
      Effect.map(toOralSessionQuizDto),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        UserLockError: failUserLock,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        StudyWriteError: failStudyWrite,
        StudySessionMissing: () => studySessionNotFound,
        OralQuizNotOffered: () => oralQuizUnavailable,
        OralQuizFormatNotSupported: () => oralQuizFormatUnsupported,
        TransactionError: failTransaction,
      }),
    ),
  AnswerOralQuizCheck: ({ params, payload }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          answerOralQuizCheck(
            user.id,
            params.qualificationPathId,
            params.sessionId,
            params.position,
            payload.optionIds,
          ),
        ),
      ),
      Effect.flatMap(({ check, quiz, awardedXp, rewards }) =>
        Effect.map(signedOralQuizCheckDto(check), checkDto => ({
          awardedXp,
          rewards: toLearningRewardsDto(rewards),
          check: checkDto,
          quiz: toOralSessionQuizDto(quiz),
        })),
      ),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        UserLockError: failUserLock,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        StudyWriteError: failStudyWrite,
        OralQuizCheckMissing: () => oralQuizCheckNotFound,
        OralQuizCheckAlreadyChecked: () => oralQuizCheckAlreadyAnswered,
        OralQuizCheckRevoked: () => oralQuizCheckWithdrawn,
        OralQuizSelectionNotAllowed: () => invalidOralQuizSelection,
        StreakReadError: failStreakRead,
        StreakWriteError: failStreakWrite,
        XpReadError: failXpRead,
        XpWriteError: failXpWrite,
        NotificationsWriteError: failNotificationsWrite,
        TransactionError: failTransaction,
      }),
    ),
} satisfies {
  GetOralSessionQuiz: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.GetOralSessionQuiz,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.OralStudy.endpoints.GetOralSessionQuiz>,
    unknown
  >
  GetOralQuizChecks: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.GetOralQuizChecks,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.OralStudy.endpoints.GetOralQuizChecks>,
    unknown
  >
  StartOralSessionQuiz: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.StartOralSessionQuiz,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.OralStudy.endpoints.StartOralSessionQuiz>,
    unknown
  >
  AnswerOralQuizCheck: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.AnswerOralQuizCheck,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.OralStudy.endpoints.AnswerOralQuizCheck>,
    unknown
  >
}

import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import {
  withContentAssetAddresses,
  withPageContentAssetAddresses,
} from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import { toLearningRewardsDto } from '~backend/modules/learning-xp/http/Mappers.js'
import { studySessionNotFound } from '~backend/modules/learning/http/Errors.js'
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
import { pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
} from '~backend/runtime/http/RateLimit.js'
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'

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
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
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
        PathPermissionDenied: () => pathAccessDenied,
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
        PathPermissionDenied: () => pathAccessDenied,
        StudySessionMissing: () => studySessionNotFound,
        OralQuizNotOffered: () => oralQuizUnavailable,
        OralQuizFormatNotSupported: () => oralQuizFormatUnsupported,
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
        PathPermissionDenied: () => pathAccessDenied,
        OralQuizCheckMissing: () => oralQuizCheckNotFound,
        OralQuizCheckAlreadyChecked: () => oralQuizCheckAlreadyAnswered,
        OralQuizCheckRevoked: () => oralQuizCheckWithdrawn,
        OralQuizSelectionNotAllowed: () => invalidOralQuizSelection,
      }),
    ),
} satisfies {
  GetOralSessionQuiz: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralSessionQuiz,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.OralStudy.endpoints.GetOralSessionQuiz>,
    unknown
  >
  GetOralQuizChecks: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralQuizChecks,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.OralStudy.endpoints.GetOralQuizChecks>,
    unknown
  >
  StartOralSessionQuiz: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.StartOralSessionQuiz,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.StartOralSessionQuiz
    >,
    unknown
  >
  AnswerOralQuizCheck: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.AnswerOralQuizCheck,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.AnswerOralQuizCheck
    >,
    unknown
  >
}

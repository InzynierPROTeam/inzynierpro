import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { StudySessionNotFound } from '@inzpro/api-contracts/modules/learning/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import * as SharedRewardsResponseMapper from '~backend/modules/gamification/http/SharedResponseMapper.js'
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
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'
import {
  withContentAssetAddresses,
  withPageContentAssetAddresses,
} from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

const signedOralQuizCheckDto = withContentAssetAddresses(
  check => revealedQuizCheckContents([check]),
  toOralQuizCheckDto,
)

export const quizHandlers = {
  GetOralSessionQuiz: ({ params }) =>
    Effect.flatMap(CurrentUser, user =>
      getOralSessionQuizState(user.id, params.qualificationPathId, params.sessionId),
    ).pipe(
      Effect.map(
        Option.match({
          onNone: () => null,
          onSome: ({ quiz, availableFormats }) => ({
            quiz: Option.match(quiz, { onNone: () => null, onSome: toOralSessionQuizDto }),
            availableFormats,
          }),
        }),
      ),
      Effect.catchTags({ PathPermissionDenied: () => Effect.fail(new PathAccessDenied()) }),
    ),
  GetOralQuizChecks: ({ params, query }) =>
    Effect.flatMap(CurrentUser, user =>
      getOralQuizChecks(user.id, params.qualificationPathId, params.sessionId, query),
    ).pipe(
      Effect.flatMap(
        withPageContentAssetAddresses(
          check => revealedQuizCheckContents([check]),
          toOralQuizCheckDto,
        ),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
        InvalidCursor: () => invalidCursor,
      }),
    ),
  StartOralSessionQuiz: ({ params, payload }) =>
    Effect.flatMap(CurrentUser, user =>
      startOralSessionQuiz(user.id, params.qualificationPathId, params.sessionId, payload.formats),
    ).pipe(
      Effect.map(toOralSessionQuizDto),
      Effect.catchTags({
        PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
        StudySessionNotFound: () => Effect.fail(new StudySessionNotFound()),
        OralQuizNotOffered: () => oralQuizUnavailable,
        OralQuizFormatNotSupported: () => oralQuizFormatUnsupported,
      }),
    ),
  AnswerOralQuizCheck: ({ params, payload }) =>
    Effect.flatMap(CurrentUser, user =>
      answerOralQuizCheck(
        user.id,
        params.qualificationPathId,
        params.sessionId,
        params.position,
        payload.optionIds,
      ),
    ).pipe(
      Effect.flatMap(({ check, quiz, awardedXp, rewards }) =>
        Effect.map(signedOralQuizCheckDto(check), checkDto => ({
          awardedXp,
          rewards: SharedRewardsResponseMapper.toResponse(rewards),
          check: checkDto,
          quiz: toOralSessionQuizDto(quiz),
        })),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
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

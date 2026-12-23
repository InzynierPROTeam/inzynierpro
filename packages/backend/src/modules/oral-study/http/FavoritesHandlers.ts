import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  QuestionNotFound,
  StaleSessionPreview,
} from '@inzpro/api-contracts/modules/learning/errors'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { markOralFavorite } from '~backend/modules/oral-study/application/MarkOralFavoriteCommand.js'
import { getOralFavoriteQuestions } from '~backend/modules/oral-study/application/OralFavoriteQuestionsQuery.js'
import {
  getOralFavoritesPreview,
  getOralFavoritesSession,
} from '~backend/modules/oral-study/application/OralFavoritesPreviewQuery.js'
import { startOralFavoritesSession } from '~backend/modules/oral-study/application/StartOralFavoritesSessionCommand.js'
import { unmarkOralFavorite } from '~backend/modules/oral-study/application/UnmarkOralFavoriteCommand.js'
import {
  oralCategoryNotFound,
  oralSessionAlreadyStarted,
} from '~backend/modules/oral-study/http/Errors.js'
import {
  toOralFavoriteQuestionItemDto,
  toOralFavoritesPreviewDto,
  toOralStudySessionDto,
} from '~backend/modules/oral-study/http/Mappers.js'
import { pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withPageContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

export const favoritesHandlers = {
  GetOralFavoriteQuestions: ({ params, query }) =>
    Effect.flatMap(CurrentUser, user =>
      getOralFavoriteQuestions(
        user.id,
        params.qualificationPathId,
        Option.fromNullishOr(query.categoryId),
        query,
      ),
    ).pipe(
      Effect.flatMap(
        withPageContentAssetAddresses(question => [question.body], toOralFavoriteQuestionItemDto),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  UnmarkOralFavoriteQuestion: ({ params }) =>
    Effect.flatMap(CurrentUser, user =>
      unmarkOralFavorite(user.id, params.qualificationPathId, params.questionId),
    ).pipe(Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied })),
  MarkOralFavoriteQuestion: ({ params }) =>
    Effect.flatMap(CurrentUser, user =>
      markOralFavorite(user.id, params.qualificationPathId, params.questionId),
    ).pipe(
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        QuestionNotOnPath: () => Effect.fail(new QuestionNotFound()),
      }),
    ),
  GetOralFavoritesPreview: ({ params, query }) =>
    Effect.flatMap(CurrentUser, user =>
      getOralFavoritesPreview(
        user.id,
        params.qualificationPathId,
        Option.fromNullishOr(query.categoryId),
      ),
    ).pipe(
      Effect.map(Option.map(toOralFavoritesPreviewDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  GetOralFavoritesSession: ({ params, query }) =>
    Effect.flatMap(CurrentUser, user =>
      getOralFavoritesSession(
        user.id,
        params.qualificationPathId,
        Option.fromNullishOr(query.categoryId),
      ),
    ).pipe(
      Effect.map(Option.map(toOralStudySessionDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  StartOralFavoritesSession: ({ params, payload }) =>
    Effect.flatMap(CurrentUser, user =>
      startOralFavoritesSession(
        user.id,
        params.qualificationPathId,
        Option.fromNullishOr(payload.categoryId),
        payload.questionCount,
      ),
    ).pipe(
      Effect.map(toOralStudySessionDto),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        StaleSessionScope: () => Effect.fail(new StaleSessionPreview()),
        OralCategoryNotOnPath: () => oralCategoryNotFound,
        UnfinishedOralSessionExists: oralSessionAlreadyStarted,
      }),
    ),
} satisfies {
  GetOralFavoriteQuestions: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralFavoriteQuestions,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.GetOralFavoriteQuestions
    >,
    unknown
  >
  UnmarkOralFavoriteQuestion: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.UnmarkOralFavoriteQuestion,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.UnmarkOralFavoriteQuestion
    >,
    unknown
  >
  MarkOralFavoriteQuestion: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.MarkOralFavoriteQuestion,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.MarkOralFavoriteQuestion
    >,
    unknown
  >
  GetOralFavoritesPreview: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralFavoritesPreview,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.GetOralFavoritesPreview
    >,
    unknown
  >
  GetOralFavoritesSession: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralFavoritesSession,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.GetOralFavoritesSession
    >,
    unknown
  >
  StartOralFavoritesSession: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.StartOralFavoritesSession,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.StartOralFavoritesSession
    >,
    unknown
  >
}

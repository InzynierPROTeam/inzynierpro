import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { questionNotFound, staleSessionPreview } from '~backend/modules/learning/http/Errors.js'
import { pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { getFavoriteQuestions } from '~backend/modules/written-study/application/FavoriteQuestionsQuery.js'
import { getFavoritesPreview } from '~backend/modules/written-study/application/FavoritesPreviewQuery.js'
import { getFavoritesSession } from '~backend/modules/written-study/application/FavoritesSessionQuery.js'
import { markFavorite } from '~backend/modules/written-study/application/MarkFavoriteCommand.js'
import { startFavoritesSession } from '~backend/modules/written-study/application/StartFavoritesSessionCommand.js'
import { unmarkFavorite } from '~backend/modules/written-study/application/UnmarkFavoriteCommand.js'
import {
  documentNotFound,
  studySessionAlreadyStarted,
} from '~backend/modules/written-study/http/Errors.js'
import {
  toFavoritesPreviewDto,
  toStudySessionDto,
} from '~backend/modules/written-study/http/Mappers.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
} from '~backend/runtime/http/RateLimit.js'
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'

export const favoritesHandlers = {
  MarkFavoriteQuestion: ({ params }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          markFavorite(user.id, params.qualificationPathId, params.questionId),
        ),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        QuestionNotOnPath: () => questionNotFound,
      }),
    ),
  UnmarkFavoriteQuestion: ({ params }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          unmarkFavorite(user.id, params.qualificationPathId, params.questionId),
        ),
      ),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  GetFavoriteQuestions: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getFavoriteQuestions(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(query.documentId),
            query,
          ),
        ),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  GetFavoritesPreview: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getFavoritesPreview(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(query.documentId),
          ),
        ),
      ),
      Effect.map(Option.map(toFavoritesPreviewDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  GetFavoritesSession: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getFavoritesSession(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(query.documentId),
          ),
        ),
      ),
      Effect.map(Option.map(toStudySessionDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  StartFavoritesSession: ({ params, payload }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          startFavoritesSession(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(payload.documentId),
            payload.questionCount,
          ),
        ),
      ),
      Effect.map(toStudySessionDto),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        StudyDocumentNotFound: () => documentNotFound,
        StaleSessionScope: () => staleSessionPreview,
        UnfinishedSessionExists: studySessionAlreadyStarted,
      }),
    ),
} satisfies {
  MarkFavoriteQuestion: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.Study.endpoints.MarkFavoriteQuestion,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.Study.endpoints.MarkFavoriteQuestion>,
    unknown
  >
  UnmarkFavoriteQuestion: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.Study.endpoints.UnmarkFavoriteQuestion,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.Study.endpoints.UnmarkFavoriteQuestion>,
    unknown
  >
  GetFavoriteQuestions: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.Study.endpoints.GetFavoriteQuestions,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.Study.endpoints.GetFavoriteQuestions>,
    unknown
  >
  GetFavoritesPreview: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.Study.endpoints.GetFavoritesPreview,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.Study.endpoints.GetFavoritesPreview>,
    unknown
  >
  GetFavoritesSession: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.Study.endpoints.GetFavoritesSession,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.Study.endpoints.GetFavoritesSession>,
    unknown
  >
  StartFavoritesSession: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.Study.endpoints.StartFavoritesSession,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.Study.endpoints.StartFavoritesSession>,
    unknown
  >
}

import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { failTransaction } from '~backend/database/Transaction.js'
import { failUserLock } from '~backend/modules/identity/http/Errors.js'
import { withPageContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import {
  questionNotFound,
  failStudyRead,
  failStudyWrite,
  staleSessionPreview,
} from '~backend/modules/learning/http/Errors.js'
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
import { failPreparationRead, pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
} from '~backend/runtime/http/RateLimit.js'

export const favoritesHandlers = {
  GetOralFavoriteQuestions: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getOralFavoriteQuestions(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(query.categoryId),
            query,
          ),
        ),
      ),
      Effect.flatMap(
        withPageContentAssetAddresses(question => [question.body], toOralFavoriteQuestionItemDto),
      ),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  UnmarkOralFavoriteQuestion: ({ params }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          unmarkOralFavorite(user.id, params.qualificationPathId, params.questionId),
        ),
      ),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyWriteError: failStudyWrite,
      }),
    ),
  MarkOralFavoriteQuestion: ({ params }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          markOralFavorite(user.id, params.qualificationPathId, params.questionId),
        ),
      ),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        StudyWriteError: failStudyWrite,
        QuestionNotOnPath: () => questionNotFound,
      }),
    ),
  GetOralFavoritesPreview: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getOralFavoritesPreview(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(query.categoryId),
          ),
        ),
      ),
      Effect.map(Option.map(toOralFavoritesPreviewDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
      }),
    ),
  GetOralFavoritesSession: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getOralFavoritesSession(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(query.categoryId),
          ),
        ),
      ),
      Effect.map(Option.map(toOralStudySessionDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
      }),
    ),
  StartOralFavoritesSession: ({ params, payload }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          startOralFavoritesSession(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(payload.categoryId),
            payload.questionCount,
          ),
        ),
      ),
      Effect.map(toOralStudySessionDto),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        UserLockError: failUserLock,
        StudyWriteError: failStudyWrite,
        StaleSessionScope: () => staleSessionPreview,
        OralCategoryNotOnPath: () => oralCategoryNotFound,
        UnfinishedOralSessionExists: oralSessionAlreadyStarted,
        TransactionError: failTransaction,
      }),
    ),
} satisfies {
  GetOralFavoriteQuestions: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.GetOralFavoriteQuestions,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.OralStudy.endpoints.GetOralFavoriteQuestions>,
    unknown
  >
  UnmarkOralFavoriteQuestion: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.UnmarkOralFavoriteQuestion,
    HttpApiEndpoint.MiddlewareError<
      typeof Api.groups.OralStudy.endpoints.UnmarkOralFavoriteQuestion
    >,
    unknown
  >
  MarkOralFavoriteQuestion: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.MarkOralFavoriteQuestion,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.OralStudy.endpoints.MarkOralFavoriteQuestion>,
    unknown
  >
  GetOralFavoritesPreview: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.GetOralFavoritesPreview,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.OralStudy.endpoints.GetOralFavoritesPreview>,
    unknown
  >
  GetOralFavoritesSession: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.GetOralFavoritesSession,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.OralStudy.endpoints.GetOralFavoritesSession>,
    unknown
  >
  StartOralFavoritesSession: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.StartOralFavoritesSession,
    HttpApiEndpoint.MiddlewareError<
      typeof Api.groups.OralStudy.endpoints.StartOralFavoritesSession
    >,
    unknown
  >
}

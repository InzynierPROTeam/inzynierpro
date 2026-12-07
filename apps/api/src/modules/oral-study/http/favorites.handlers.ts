import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { type CursorPage, mapCursorPage } from '~api/lib/cursor-pagination.js'
import { invalidCursor } from '~api/lib/invalid-cursor.js'
import { accountReadLimit, accountWriteLimit, limitByUser } from '~api/lib/rate-limit.js'
import { failTransaction } from '~api/lib/transaction.js'
import { withContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.service.js'
import {
  questionNotFound,
  failStudyRead,
  failStudyWrite,
  staleSessionPreview,
} from '~api/modules/learning/http/errors.js'
import { markOralFavorite } from '~api/modules/oral-study/application/mark-oral-favorite.command.js'
import { getOralFavoriteQuestions } from '~api/modules/oral-study/application/oral-favorite-questions.query.js'
import {
  getOralFavoritesPreview,
  getOralFavoritesSession,
} from '~api/modules/oral-study/application/oral-favorites-preview.query.js'
import { startOralFavoritesSession } from '~api/modules/oral-study/application/start-oral-favorites-session.command.js'
import { unmarkOralFavorite } from '~api/modules/oral-study/application/unmark-oral-favorite.command.js'
import type { OralFavoriteQuestionItem } from '~api/modules/oral-study/domain/oral-personal-question.model.js'
import {
  oralCategoryNotFound,
  oralSessionAlreadyStarted,
} from '~api/modules/oral-study/http/errors.js'
import {
  toOralFavoriteQuestionItemDto,
  toOralFavoritesPreviewDto,
  toOralStudySessionDto,
} from '~api/modules/oral-study/http/mappers.js'
import {
  failPreparationRead,
  failPreparationWrite,
  pathAccessDenied,
} from '~api/modules/preparation/http/errors.js'

const signedFavoriteQuestionsDto = withContentAssetAddresses(
  (page: CursorPage<OralFavoriteQuestionItem>) => page.data.map(question => question.body),
  (page, addresses) =>
    mapCursorPage(page, question => toOralFavoriteQuestionItemDto(question, addresses)),
)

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
      Effect.flatMap(signedFavoriteQuestionsDto),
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
        PreparationWriteError: failPreparationWrite,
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

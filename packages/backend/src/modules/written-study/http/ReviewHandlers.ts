import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { failTransaction } from '~backend/database/Transaction.js'
import { failUserLock } from '~backend/modules/identity/http/Errors.js'
import {
  failStudyRead,
  failStudyWrite,
  staleSessionPreview,
} from '~backend/modules/learning/http/Errors.js'
import { pathAccessDenied, failPreparationRead } from '~backend/modules/preparation/http/Errors.js'
import { getReviewPreview } from '~backend/modules/written-study/application/ReviewPreviewQuery.js'
import { getReviewSession } from '~backend/modules/written-study/application/ReviewSessionQuery.js'
import { startReviewSession } from '~backend/modules/written-study/application/StartReviewSessionCommand.js'
import {
  documentNotFound,
  studySessionAlreadyStarted,
} from '~backend/modules/written-study/http/Errors.js'
import {
  toReviewPreviewDto,
  toStudySessionDto,
} from '~backend/modules/written-study/http/Mappers.js'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
} from '~backend/runtime/http/RateLimit.js'

export const reviewHandlers = {
  GetReviewPreview: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getReviewPreview(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(query.documentId),
          ),
        ),
      ),
      Effect.map(Option.map(toReviewPreviewDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
      }),
    ),
  GetReviewSession: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getReviewSession(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(query.documentId),
          ),
        ),
      ),
      Effect.map(Option.map(toStudySessionDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
      }),
    ),
  StartReviewSession: ({ params, payload }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          startReviewSession(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(payload.documentId),
            payload.questionCount,
          ),
        ),
      ),
      Effect.map(toStudySessionDto),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        UserLockError: failUserLock,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        StudyWriteError: failStudyWrite,
        StudyDocumentNotFound: () => documentNotFound,
        StaleSessionScope: () => staleSessionPreview,
        UnfinishedSessionExists: studySessionAlreadyStarted,
        TransactionError: failTransaction,
      }),
    ),
} satisfies {
  GetReviewPreview: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.GetReviewPreview,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.GetReviewPreview>,
    unknown
  >
  GetReviewSession: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.GetReviewSession,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.GetReviewSession>,
    unknown
  >
  StartReviewSession: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.StartReviewSession,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.StartReviewSession>,
    unknown
  >
}

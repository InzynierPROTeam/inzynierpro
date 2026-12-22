import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { staleSessionPreview } from '~backend/modules/learning/http/Errors.js'
import { pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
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
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'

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
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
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
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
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
        PathPermissionDenied: () => pathAccessDenied,
        StudyDocumentNotFound: () => documentNotFound,
        StaleSessionScope: () => staleSessionPreview,
        UnfinishedSessionExists: studySessionAlreadyStarted,
      }),
    ),
} satisfies {
  GetReviewPreview: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.Study.endpoints.GetReviewPreview,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.Study.endpoints.GetReviewPreview>,
    unknown
  >
  GetReviewSession: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.Study.endpoints.GetReviewSession,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.Study.endpoints.GetReviewSession>,
    unknown
  >
  StartReviewSession: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.Study.endpoints.StartReviewSession,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.Study.endpoints.StartReviewSession>,
    unknown
  >
}

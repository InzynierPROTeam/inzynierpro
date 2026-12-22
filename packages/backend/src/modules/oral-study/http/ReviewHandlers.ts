import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { pathOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { staleSessionPreview } from '~backend/modules/learning/http/Errors.js'
import {
  getOralReviewPreview,
  getOralReviewSession,
} from '~backend/modules/oral-study/application/OralReviewPreviewQuery.js'
import { startOralReviewSession } from '~backend/modules/oral-study/application/StartOralReviewSessionCommand.js'
import {
  districtChamberNotChosen,
  oralCategoryNotFound,
  oralSessionAlreadyStarted,
} from '~backend/modules/oral-study/http/Errors.js'
import {
  toOralReviewPreviewDto,
  toOralStudySessionDto,
} from '~backend/modules/oral-study/http/Mappers.js'
import { pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
} from '~backend/runtime/http/RateLimit.js'
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'

export const reviewHandlers = {
  GetOralReviewPreview: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getOralReviewPreview(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(query.categoryId),
            query.questionScope ?? pathOralQuestionScope,
          ),
        ),
      ),
      Effect.map(Option.map(toOralReviewPreviewDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        DistrictChamberNotChosen: () => districtChamberNotChosen,
      }),
    ),
  GetOralReviewSession: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getOralReviewSession(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(query.categoryId),
          ),
        ),
      ),
      Effect.map(Option.map(toOralStudySessionDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  StartOralReviewSession: ({ params, payload }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          startOralReviewSession(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(payload.categoryId),
            payload.questionCount,
            payload.questionScope ?? pathOralQuestionScope,
          ),
        ),
      ),
      Effect.map(toOralStudySessionDto),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        DistrictChamberNotChosen: () => districtChamberNotChosen,
        OralCategoryNotOnPath: () => oralCategoryNotFound,
        StaleSessionScope: () => staleSessionPreview,
        UnfinishedOralSessionExists: oralSessionAlreadyStarted,
      }),
    ),
} satisfies {
  GetOralReviewPreview: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralReviewPreview,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.GetOralReviewPreview
    >,
    unknown
  >
  GetOralReviewSession: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralReviewSession,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.GetOralReviewSession
    >,
    unknown
  >
  StartOralReviewSession: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.StartOralReviewSession,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.StartOralReviewSession
    >,
    unknown
  >
}

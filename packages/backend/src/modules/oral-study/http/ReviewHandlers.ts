import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { StaleSessionPreview } from '@inzpro/api-contracts/modules/learning/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { pathOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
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
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'

export const reviewHandlers = {
  GetOralReviewPreview: ({ params, query }) =>
    Effect.flatMap(CurrentUser, user =>
      getOralReviewPreview(
        user.id,
        params.qualificationPathId,
        Option.fromNullishOr(query.categoryId),
        query.questionScope ?? pathOralQuestionScope,
      ),
    ).pipe(
      Effect.map(Option.map(toOralReviewPreviewDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({
        PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
        DistrictChamberNotChosen: () => districtChamberNotChosen,
      }),
    ),
  GetOralReviewSession: ({ params, query }) =>
    Effect.flatMap(CurrentUser, user =>
      getOralReviewSession(
        user.id,
        params.qualificationPathId,
        Option.fromNullishOr(query.categoryId),
      ),
    ).pipe(
      Effect.map(Option.map(toOralStudySessionDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({ PathPermissionDenied: () => Effect.fail(new PathAccessDenied()) }),
    ),
  StartOralReviewSession: ({ params, payload }) =>
    Effect.flatMap(CurrentUser, user =>
      startOralReviewSession(
        user.id,
        params.qualificationPathId,
        Option.fromNullishOr(payload.categoryId),
        payload.questionCount,
        payload.questionScope ?? pathOralQuestionScope,
      ),
    ).pipe(
      Effect.map(toOralStudySessionDto),
      Effect.catchTags({
        PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
        DistrictChamberNotChosen: () => districtChamberNotChosen,
        OralCategoryNotOnPath: () => oralCategoryNotFound,
        StaleSessionScope: () => Effect.fail(new StaleSessionPreview()),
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

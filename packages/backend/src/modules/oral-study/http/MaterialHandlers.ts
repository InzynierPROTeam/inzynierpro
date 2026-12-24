import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { pathOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { getOralCategory } from '~backend/modules/oral-study/application/OralCategoryQuery.js'
import { getOralCategoryQuestions } from '~backend/modules/oral-study/application/OralCategoryQuestionsQuery.js'
import { getOralMaterials } from '~backend/modules/oral-study/application/OralMaterialsQuery.js'
import { getOralSessionPreview } from '~backend/modules/oral-study/application/OralSessionPreviewQuery.js'
import {
  districtChamberNotChosen,
  oralCategoryNotFound,
} from '~backend/modules/oral-study/http/Errors.js'
import {
  toOralCategoryQuestionItemDto,
  toOralSessionPreviewDto,
} from '~backend/modules/oral-study/http/Mappers.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withPageContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

export const materialHandlers = {
  GetOralMaterials: ({ query, params }) =>
    Effect.flatMap(CurrentUser, user =>
      getOralMaterials(user.id, params.qualificationPathId, query),
    ).pipe(
      Effect.catchTags({
        PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
        InvalidCursor: () => invalidCursor,
      }),
    ),
  GetOralCategory: ({ params }) =>
    Effect.flatMap(CurrentUser, user =>
      getOralCategory(user.id, params.qualificationPathId, params.categoryId),
    ).pipe(
      Effect.catchTags({
        PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
        OralCategoryNotOnPath: () => oralCategoryNotFound,
      }),
    ),
  GetOralCategoryQuestions: ({ params, query }) =>
    Effect.flatMap(CurrentUser, user =>
      getOralCategoryQuestions(user.id, params.qualificationPathId, params.categoryId, query),
    ).pipe(
      Effect.flatMap(
        withPageContentAssetAddresses(question => [question.body], toOralCategoryQuestionItemDto),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
        InvalidCursor: () => invalidCursor,
      }),
    ),
  GetOralSessionPreview: ({ params, query }) =>
    Effect.flatMap(CurrentUser, user =>
      getOralSessionPreview(
        user.id,
        params.qualificationPathId,
        Option.fromNullishOr(query.categoryId),
        Option.fromNullishOr(query.fromCategoryId),
        query.questionScope ?? pathOralQuestionScope,
      ),
    ).pipe(
      Effect.map(Option.map(toOralSessionPreviewDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({
        PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
        DistrictChamberNotChosen: () => districtChamberNotChosen,
      }),
    ),
} satisfies {
  GetOralMaterials: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralMaterials,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.OralStudy.endpoints.GetOralMaterials>,
    unknown
  >
  GetOralCategory: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralCategory,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.OralStudy.endpoints.GetOralCategory>,
    unknown
  >
  GetOralCategoryQuestions: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralCategoryQuestions,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.GetOralCategoryQuestions
    >,
    unknown
  >
  GetOralSessionPreview: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralSessionPreview,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.GetOralSessionPreview
    >,
    unknown
  >
}

import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { pathOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { invalidCursor } from '~api/lib/invalid-cursor.js'
import { accountReadLimit, limitByUser } from '~api/lib/rate-limit.js'
import { withPageContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.projection.js'
import { failStudyRead } from '~api/modules/learning/http/errors.js'
import { getOralCategoryQuestions } from '~api/modules/oral-study/application/oral-category-questions.query.js'
import { getOralCategory } from '~api/modules/oral-study/application/oral-category.query.js'
import { getOralMaterials } from '~api/modules/oral-study/application/oral-materials.query.js'
import { getOralSessionPreview } from '~api/modules/oral-study/application/oral-session-preview.query.js'
import {
  districtChamberNotChosen,
  oralCategoryNotFound,
} from '~api/modules/oral-study/http/errors.js'
import {
  toOralCategoryQuestionItemDto,
  toOralSessionPreviewDto,
} from '~api/modules/oral-study/http/mappers.js'
import { failPreparationRead, pathAccessDenied } from '~api/modules/preparation/http/errors.js'

export const materialHandlers = {
  GetOralMaterials: ({ query, params }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getOralMaterials(user.id, params.qualificationPathId, query),
        ),
      ),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        InvalidCursor: () => invalidCursor,
        StudyReadError: failStudyRead,
      }),
    ),
  GetOralCategory: ({ params }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getOralCategory(user.id, params.qualificationPathId, params.categoryId),
        ),
      ),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        OralCategoryNotOnPath: () => oralCategoryNotFound,
      }),
    ),
  GetOralCategoryQuestions: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getOralCategoryQuestions(user.id, params.qualificationPathId, params.categoryId, query),
        ),
      ),
      Effect.flatMap(
        withPageContentAssetAddresses(question => [question.body], toOralCategoryQuestionItemDto),
      ),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  GetOralSessionPreview: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getOralSessionPreview(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(query.categoryId),
            Option.fromNullishOr(query.fromCategoryId),
            query.questionScope ?? pathOralQuestionScope,
          ),
        ),
      ),
      Effect.map(Option.map(toOralSessionPreviewDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        DistrictChamberNotChosen: () => districtChamberNotChosen,
      }),
    ),
} satisfies {
  GetOralMaterials: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.GetOralMaterials,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.OralStudy.endpoints.GetOralMaterials>,
    unknown
  >
  GetOralCategory: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.GetOralCategory,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.OralStudy.endpoints.GetOralCategory>,
    unknown
  >
  GetOralCategoryQuestions: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.GetOralCategoryQuestions,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.OralStudy.endpoints.GetOralCategoryQuestions>,
    unknown
  >
  GetOralSessionPreview: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.GetOralSessionPreview,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.OralStudy.endpoints.GetOralSessionPreview>,
    unknown
  >
}

import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { pathOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { withPageContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import { failStudyRead } from '~backend/modules/learning/http/Errors.js'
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
import { failPreparationRead, pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { accountReadLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'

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

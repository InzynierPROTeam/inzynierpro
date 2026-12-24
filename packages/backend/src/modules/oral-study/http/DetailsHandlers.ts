import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { QuestionNotFound } from '@inzpro/api-contracts/modules/learning/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import {
  type WithQuestionReferences,
  withOralQuestionReferences,
} from '~backend/modules/learning-content/application/QuestionReferencesProjection.js'
import { questionReferenceContents } from '~backend/modules/learning-content/public.js'
import { getOralQuestionDetails } from '~backend/modules/oral-study/application/OralQuestionDetailsQuery.js'
import type { OralQuestionDetails } from '~backend/modules/oral-study/domain/OralQuestionDetailsModel.js'
import { toOralQuestionDetailsDto } from '~backend/modules/oral-study/http/Mappers.js'
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

const signedQuestionDetailsDto = withContentAssetAddresses(
  ({ question, references }: WithQuestionReferences<OralQuestionDetails>) => [
    question.body,
    question.answer,
    ...questionReferenceContents(references),
  ],
  toOralQuestionDetailsDto,
)

const questionDetailsDto = (pathId: QualificationPathId) => (details: OralQuestionDetails) =>
  withOralQuestionReferences(pathId)(details).pipe(Effect.flatMap(signedQuestionDetailsDto))

export const detailsHandlers = {
  GetOralQuestionDetails: ({ params }) =>
    Effect.flatMap(CurrentUser, user =>
      getOralQuestionDetails(user.id, params.qualificationPathId, params.questionId),
    ).pipe(
      Effect.flatMap(questionDetailsDto(params.qualificationPathId)),
      Effect.catchTags({
        PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
        QuestionNotOnPath: () => Effect.fail(new QuestionNotFound()),
      }),
    ),
} satisfies {
  GetOralQuestionDetails: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralQuestionDetails,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.GetOralQuestionDetails
    >,
    unknown
  >
}

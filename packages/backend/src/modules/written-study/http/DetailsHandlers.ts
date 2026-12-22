import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { withContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import {
  type WithQuestionReferences,
  withWrittenQuestionReferences,
} from '~backend/modules/learning-content/application/QuestionReferencesProjection.js'
import { questionReferenceContents } from '~backend/modules/learning-content/http/Mappers.js'
import { questionNotFound } from '~backend/modules/learning/http/Errors.js'
import { pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { getQuestionDetails } from '~backend/modules/written-study/application/QuestionDetailsQuery.js'
import type { QuestionDetails } from '~backend/modules/written-study/domain/QuestionDetailsModel.js'
import { toQuestionDetailsDto } from '~backend/modules/written-study/http/Mappers.js'
import { accountReadLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'

const signedQuestionDetailsDto = withContentAssetAddresses(
  ({ question, references }: WithQuestionReferences<QuestionDetails>) => [
    question.explanation,
    ...questionReferenceContents(references),
  ],
  toQuestionDetailsDto,
)

const questionDetailsDto = (pathId: QualificationPathId) => (details: QuestionDetails) =>
  withWrittenQuestionReferences(pathId)(details).pipe(Effect.flatMap(signedQuestionDetailsDto))

export const detailsHandlers = {
  GetQuestionDetails: ({ params }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getQuestionDetails(user.id, params.qualificationPathId, params.questionId),
        ),
      ),
      Effect.flatMap(questionDetailsDto(params.qualificationPathId)),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        QuestionNotOnPath: () => questionNotFound,
      }),
    ),
} satisfies {
  GetQuestionDetails: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.Study.endpoints.GetQuestionDetails,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.Study.endpoints.GetQuestionDetails>,
    unknown
  >
}

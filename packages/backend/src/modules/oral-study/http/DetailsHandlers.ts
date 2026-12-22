import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { accountReadLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'
import { withContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import {
  type WithQuestionReferences,
  withOralQuestionReferences,
} from '~backend/modules/learning-content/application/QuestionReferencesProjection.js'
import { failLearningContentRead } from '~backend/modules/learning-content/http/Errors.js'
import { questionReferenceContents } from '~backend/modules/learning-content/http/Mappers.js'
import { failStudyRead, questionNotFound } from '~backend/modules/learning/http/Errors.js'
import { getOralQuestionDetails } from '~backend/modules/oral-study/application/OralQuestionDetailsQuery.js'
import type { OralQuestionDetails } from '~backend/modules/oral-study/domain/OralQuestionDetailsModel.js'
import { toOralQuestionDetailsDto } from '~backend/modules/oral-study/http/Mappers.js'
import { failPreparationRead, pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'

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
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getOralQuestionDetails(user.id, params.qualificationPathId, params.questionId),
        ),
      ),
      Effect.flatMap(questionDetailsDto(params.qualificationPathId)),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        LearningContentReadError: failLearningContentRead,
        QuestionNotOnPath: () => questionNotFound,
      }),
    ),
} satisfies {
  GetOralQuestionDetails: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.GetOralQuestionDetails,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.OralStudy.endpoints.GetOralQuestionDetails>,
    unknown
  >
}

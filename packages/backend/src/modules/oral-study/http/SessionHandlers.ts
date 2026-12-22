import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { pathOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { withContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import {
  type WithQuestionReferences,
  withOralQuestionReferences,
} from '~backend/modules/learning-content/application/QuestionReferencesProjection.js'
import { questionReferenceContents } from '~backend/modules/learning-content/http/Mappers.js'
import { toLearningRewardsDto } from '~backend/modules/learning-xp/http/Mappers.js'
import {
  sessionQuestionNotFound,
  sessionQuestionWithdrawn,
  staleSessionPreview,
  studySessionEnded,
  studySessionNotFound,
} from '~backend/modules/learning/http/Errors.js'
import { endOralSession } from '~backend/modules/oral-study/application/EndOralSessionCommand.js'
import { getOralSessionNextStep } from '~backend/modules/oral-study/application/OralSessionNextStepQuery.js'
import {
  getLatestOralSession,
  getOralSession,
  getOralSessionQuestion,
  getOralSessionResults,
  getOralSessionSummary,
} from '~backend/modules/oral-study/application/OralSessionQuery.js'
import { startOralSession } from '~backend/modules/oral-study/application/StartOralSessionCommand.js'
import { submitOralSelfAssessment } from '~backend/modules/oral-study/application/SubmitOralSelfAssessmentCommand.js'
import type { OralSessionQuestion } from '~backend/modules/oral-study/domain/OralStudySessionModel.js'
import {
  districtChamberNotChosen,
  invalidOralSelfAssessment,
  oralCategoryNotFound,
  oralSelfAssessmentAlreadySubmitted,
  oralSessionAlreadyStarted,
} from '~backend/modules/oral-study/http/Errors.js'
import {
  toOralSessionNextStepDto,
  toOralSessionQuestionDto,
  toOralSessionQuestionResultDto,
  toOralStudySessionDto,
  toOralStudySessionSummaryDto,
} from '~backend/modules/oral-study/http/Mappers.js'
import { pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
} from '~backend/runtime/http/RateLimit.js'
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'

const signedOralSessionQuestionDto = withContentAssetAddresses(
  ({ question, references }: WithQuestionReferences<OralSessionQuestion>) => [
    question.body,
    question.answer,
    ...questionReferenceContents(references),
  ],
  toOralSessionQuestionDto,
)

const oralSessionQuestionDto = (pathId: QualificationPathId) => (question: OralSessionQuestion) =>
  withOralQuestionReferences(pathId)(question).pipe(Effect.flatMap(signedOralSessionQuestionDto))

export const sessionHandlers = {
  StartOralSession: ({ params, payload }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          startOralSession(
            user.id,
            params.qualificationPathId,
            payload.categoryId,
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
  GetLatestOralSession: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getLatestOralSession(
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
  GetOralSession: ({ params }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getOralSession(user.id, params.qualificationPathId, params.sessionId),
        ),
      ),
      Effect.map(Option.map(toOralStudySessionDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  GetOralSessionNextStep: ({ params }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getOralSessionNextStep(user.id, params.qualificationPathId, params.sessionId),
        ),
      ),
      Effect.map(Option.map(toOralSessionNextStepDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  GetOralSessionSummary: ({ params }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getOralSessionSummary(user.id, params.qualificationPathId, params.sessionId),
        ),
      ),
      Effect.map(Option.map(toOralStudySessionSummaryDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  GetOralSessionResults: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getOralSessionResults(user.id, params.qualificationPathId, params.sessionId, query),
        ),
      ),
      Effect.map(page => mapCursorPage(page, toOralSessionQuestionResultDto)),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  EndOralSession: ({ params }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          endOralSession(user.id, params.qualificationPathId, params.sessionId),
        ),
      ),
      Effect.map(({ session, rewards }) => ({
        session: toOralStudySessionDto(session),
        rewards: toLearningRewardsDto(rewards),
      })),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        StudySessionMissing: () => studySessionNotFound,
      }),
    ),
  GetOralSessionQuestion: ({ params }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getOralSessionQuestion(
            user.id,
            params.qualificationPathId,
            params.sessionId,
            params.position,
          ),
        ),
      ),
      Effect.flatMap(
        Option.match({
          onNone: () => Effect.succeed(null),
          onSome: oralSessionQuestionDto(params.qualificationPathId),
        }),
      ),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  SubmitOralSelfAssessment: ({ params, payload }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          submitOralSelfAssessment(
            user.id,
            params.qualificationPathId,
            params.sessionId,
            params.position,
            payload.oralRevisionId,
            payload.selfAssessment,
          ),
        ),
      ),
      Effect.flatMap(({ question, session, awardedXp, rewards }) =>
        Effect.map(oralSessionQuestionDto(params.qualificationPathId)(question), questionDto => ({
          awardedXp,
          rewards: toLearningRewardsDto(rewards),
          question: questionDto,
          session: toOralStudySessionDto(session),
        })),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        SessionQuestionMissing: () => sessionQuestionNotFound,
        SessionAlreadyEnded: () => studySessionEnded,
        QuestionRevisionWithdrawn: () => sessionQuestionWithdrawn,
        OralRevisionNotInSession: () => invalidOralSelfAssessment,
        OralQuestionAlreadyAssessed: () => oralSelfAssessmentAlreadySubmitted,
      }),
    ),
} satisfies {
  StartOralSession: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.StartOralSession,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.OralStudy.endpoints.StartOralSession>,
    unknown
  >
  GetLatestOralSession: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetLatestOralSession,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.GetLatestOralSession
    >,
    unknown
  >
  GetOralSession: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralSession,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.OralStudy.endpoints.GetOralSession>,
    unknown
  >
  GetOralSessionNextStep: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralSessionNextStep,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.GetOralSessionNextStep
    >,
    unknown
  >
  GetOralSessionSummary: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralSessionSummary,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.GetOralSessionSummary
    >,
    unknown
  >
  GetOralSessionResults: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralSessionResults,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.GetOralSessionResults
    >,
    unknown
  >
  EndOralSession: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.EndOralSession,
    HttpApiEndpoint.MiddlewareError<typeof ServerApi.groups.OralStudy.endpoints.EndOralSession>,
    unknown
  >
  GetOralSessionQuestion: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralSessionQuestion,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.GetOralSessionQuestion
    >,
    unknown
  >
  SubmitOralSelfAssessment: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.SubmitOralSelfAssessment,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.SubmitOralSelfAssessment
    >,
    unknown
  >
}

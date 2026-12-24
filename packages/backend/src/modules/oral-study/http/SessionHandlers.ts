import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  SessionQuestionNotFound,
  SessionQuestionWithdrawn,
  StaleSessionPreview,
  StudySessionEnded,
  StudySessionNotFound,
} from '@inzpro/api-contracts/modules/learning/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { pathOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import * as SharedRewardsResponseMapper from '~backend/modules/gamification/http/SharedResponseMapper.js'
import {
  type WithQuestionReferences,
  withOralQuestionReferences,
} from '~backend/modules/learning-content/application/QuestionReferencesProjection.js'
import { questionReferenceContents } from '~backend/modules/learning-content/public.js'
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
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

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
    Effect.flatMap(CurrentUser, user =>
      startOralSession(
        user.id,
        params.qualificationPathId,
        payload.categoryId,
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
  GetLatestOralSession: ({ params, query }) =>
    Effect.flatMap(CurrentUser, user =>
      getLatestOralSession(
        user.id,
        params.qualificationPathId,
        Option.fromNullishOr(query.categoryId),
      ),
    ).pipe(
      Effect.map(Option.map(toOralStudySessionDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({ PathPermissionDenied: () => Effect.fail(new PathAccessDenied()) }),
    ),
  GetOralSession: ({ params }) =>
    Effect.flatMap(CurrentUser, user =>
      getOralSession(user.id, params.qualificationPathId, params.sessionId),
    ).pipe(
      Effect.map(Option.map(toOralStudySessionDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({ PathPermissionDenied: () => Effect.fail(new PathAccessDenied()) }),
    ),
  GetOralSessionNextStep: ({ params }) =>
    Effect.flatMap(CurrentUser, user =>
      getOralSessionNextStep(user.id, params.qualificationPathId, params.sessionId),
    ).pipe(
      Effect.map(Option.map(toOralSessionNextStepDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({ PathPermissionDenied: () => Effect.fail(new PathAccessDenied()) }),
    ),
  GetOralSessionSummary: ({ params }) =>
    Effect.flatMap(CurrentUser, user =>
      getOralSessionSummary(user.id, params.qualificationPathId, params.sessionId),
    ).pipe(
      Effect.map(Option.map(toOralStudySessionSummaryDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({ PathPermissionDenied: () => Effect.fail(new PathAccessDenied()) }),
    ),
  GetOralSessionResults: ({ params, query }) =>
    Effect.flatMap(CurrentUser, user =>
      getOralSessionResults(user.id, params.qualificationPathId, params.sessionId, query),
    ).pipe(
      Effect.map(page => mapCursorPage(page, toOralSessionQuestionResultDto)),
      Effect.catchTags({
        PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
        InvalidCursor: () => invalidCursor,
      }),
    ),
  EndOralSession: ({ params }) =>
    Effect.flatMap(CurrentUser, user =>
      endOralSession(user.id, params.qualificationPathId, params.sessionId),
    ).pipe(
      Effect.map(({ session, rewards }) => ({
        session: toOralStudySessionDto(session),
        rewards: SharedRewardsResponseMapper.toResponse(rewards),
      })),
      Effect.catchTags({
        PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
        StudySessionNotFound: () => Effect.fail(new StudySessionNotFound()),
      }),
    ),
  GetOralSessionQuestion: ({ params }) =>
    Effect.flatMap(CurrentUser, user =>
      getOralSessionQuestion(
        user.id,
        params.qualificationPathId,
        params.sessionId,
        params.position,
      ),
    ).pipe(
      Effect.flatMap(
        Option.match({
          onNone: () => Effect.succeed(null),
          onSome: oralSessionQuestionDto(params.qualificationPathId),
        }),
      ),
      Effect.catchTags({ PathPermissionDenied: () => Effect.fail(new PathAccessDenied()) }),
    ),
  SubmitOralSelfAssessment: ({ params, payload }) =>
    Effect.flatMap(CurrentUser, user =>
      submitOralSelfAssessment(
        user.id,
        params.qualificationPathId,
        params.sessionId,
        params.position,
        payload.oralRevisionId,
        payload.selfAssessment,
      ),
    ).pipe(
      Effect.flatMap(({ question, session, awardedXp, rewards }) =>
        Effect.map(oralSessionQuestionDto(params.qualificationPathId)(question), questionDto => ({
          awardedXp,
          rewards: SharedRewardsResponseMapper.toResponse(rewards),
          question: questionDto,
          session: toOralStudySessionDto(session),
        })),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
        SessionQuestionNotFound: () => Effect.fail(new SessionQuestionNotFound()),
        SessionAlreadyEnded: () => Effect.fail(new StudySessionEnded()),
        QuestionRevisionWithdrawn: () => Effect.fail(new SessionQuestionWithdrawn()),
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

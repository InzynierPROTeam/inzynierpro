import {
  SessionQuestionNotFound,
  SessionQuestionWithdrawn,
  StudySessionEnded,
} from '@inzpro/api-contracts/modules/learning/errors'
import {
  InvalidOralSelfAssessment,
  OralSelfAssessmentAlreadySubmitted,
} from '@inzpro/api-contracts/modules/oral-study/errors'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  favoritesStudySession,
  reviewStudySession,
  type StudySessionKind,
} from '@inzpro/domain/modules/learning/study-session'
import { pathOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import * as SharedResponseMapper from '~backend/modules/gamification/http/SharedResponseMapper.js'
import {
  questionReferenceContents,
  type WithQuestionReferences,
  withOralQuestionReferences,
} from '~backend/modules/learning-content/public.js'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import type { GroupHandlers } from '~backend/runtime/http/GroupHandlers.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { withContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as EndStudySessionCommand from '../application/session/EndStudySessionCommand.js'
import * as GetLatestSessionQuery from '../application/session/GetLatestSessionQuery.js'
import * as GetSessionNextStepQuery from '../application/session/GetSessionNextStepQuery.js'
import * as GetSessionPreviewQuery from '../application/session/GetSessionPreviewQuery.js'
import * as GetSessionQuery from '../application/session/GetSessionQuery.js'
import * as GetSessionQuestionQuery from '../application/session/GetSessionQuestionQuery.js'
import * as GetSessionResultsQuery from '../application/session/GetSessionResultsQuery.js'
import * as GetSessionSummaryQuery from '../application/session/GetSessionSummaryQuery.js'
import * as GetUnfinishedSessionQuery from '../application/session/GetUnfinishedSessionQuery.js'
import * as StartStudySessionCommand from '../application/session/StartStudySessionCommand.js'
import * as SubmitSelfAssessmentCommand from '../application/session/SubmitSelfAssessmentCommand.js'
import type { SessionQuestion } from '../domain/session/StudySession.js'
import * as OralStudyResponseMapper from './OralStudyResponseMapper.js'
import {
  pathAccessDenied,
  categoryNotFound,
  districtChamberNotChosen,
  staleSessionPreview,
  studySessionNotFound,
  studySessionAlreadyStarted,
} from './StudyHandlerErrors.js'
import type { PathParams } from './StudyRequestMapper.js'
import * as StudyRequestMapper from './StudyRequestMapper.js'

const nullableSessionResponse = Option.match({
  onNone: () => null,
  onSome: OralStudyResponseMapper.toSessionResponse,
})

const signedSessionQuestionResponse = withContentAssetAddresses(
  ({ question, references }: WithQuestionReferences<SessionQuestion>) => [
    question.body,
    question.answer,
    ...Option.toArray(question.expansion),
    ...questionReferenceContents(references),
  ],
  OralStudyResponseMapper.toSessionQuestionResponse,
)

const sessionQuestionResponse = (pathId: QualificationPathId) => (question: SessionQuestion) =>
  withOralQuestionReferences(pathId)(question).pipe(Effect.flatMap(signedSessionQuestionResponse))

const unfinishedSessionResponse = (
  params: PathParams,
  kind: StudySessionKind,
  categoryId: Option.Option<OralQuestionCategoryId>,
) =>
  StudyRequestMapper.pathKey(params).pipe(
    Effect.flatMap(key => GetUnfinishedSessionQuery.execute({ ...key, kind, categoryId })),
    Effect.map(nullableSessionResponse),
    Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
  )

export const handlers = {
  GetOralSessionPreview: ({ params, query }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        GetSessionPreviewQuery.execute({
          ...key,
          categoryId: Option.fromNullishOr(query.categoryId),
          fromCategoryId: Option.fromNullishOr(query.fromCategoryId),
          questionScope: query.questionScope ?? pathOralQuestionScope,
        }),
      ),
      Effect.map(Option.map(OralStudyResponseMapper.toSessionPreviewResponse)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        DistrictChamberNotChosen: () => districtChamberNotChosen,
      }),
    ),
  StartOralSession: ({ params, payload }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        StartStudySessionCommand.execute({
          ...key,
          categoryId: payload.categoryId,
          group: Option.fromNullishOr(payload.group),
          questionCount: payload.questionCount,
          questionScope: payload.questionScope ?? pathOralQuestionScope,
        }),
      ),
      Effect.map(OralStudyResponseMapper.toSessionResponse),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        DistrictChamberNotChosen: () => districtChamberNotChosen,
        StudyCategoryNotFound: () => categoryNotFound,
        StaleSessionScope: () => staleSessionPreview,
        UnfinishedSessionExists: studySessionAlreadyStarted,
      }),
    ),
  GetOralReviewSession: ({ params, query }) =>
    unfinishedSessionResponse(params, reviewStudySession, Option.fromNullishOr(query.categoryId)),
  GetOralFavoritesSession: ({ params, query }) =>
    unfinishedSessionResponse(
      params,
      favoritesStudySession,
      Option.fromNullishOr(query.categoryId),
    ),
  GetLatestOralSession: ({ params, query }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        GetLatestSessionQuery.execute({
          ...key,
          categoryId: Option.fromNullishOr(query.categoryId),
        }),
      ),
      Effect.map(nullableSessionResponse),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  GetOralSession: ({ params }) =>
    StudyRequestMapper.sessionKey(params).pipe(
      Effect.flatMap(GetSessionQuery.execute),
      Effect.map(nullableSessionResponse),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  GetOralSessionNextStep: ({ params }) =>
    StudyRequestMapper.sessionKey(params).pipe(
      Effect.flatMap(GetSessionNextStepQuery.execute),
      Effect.map(Option.map(OralStudyResponseMapper.toSessionNextStepResponse)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  GetOralSessionSummary: ({ params }) =>
    StudyRequestMapper.sessionKey(params).pipe(
      Effect.flatMap(GetSessionSummaryQuery.execute),
      Effect.map(Option.map(OralStudyResponseMapper.toSessionSummaryResponse)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  GetOralSessionResults: ({ params, query }) =>
    StudyRequestMapper.sessionKey(params).pipe(
      Effect.flatMap(key => GetSessionResultsQuery.execute({ ...key, page: query })),
      Effect.map(page =>
        mapCursorPage(page, OralStudyResponseMapper.toSessionQuestionResultResponse),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  EndOralSession: ({ params }) =>
    StudyRequestMapper.sessionKey(params).pipe(
      Effect.flatMap(EndStudySessionCommand.execute),
      Effect.map(({ session, rewards }) => ({
        session: OralStudyResponseMapper.toSessionResponse(session),
        rewards: SharedResponseMapper.toResponse(rewards),
      })),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        StudySessionNotFound: () => studySessionNotFound,
      }),
    ),
  GetOralSessionQuestion: ({ params }) =>
    StudyRequestMapper.sessionKey(params).pipe(
      Effect.flatMap(key => GetSessionQuestionQuery.execute({ ...key, position: params.position })),
      Effect.flatMap(
        Option.match({
          onNone: () => Effect.succeed(null),
          onSome: sessionQuestionResponse(params.qualificationPathId),
        }),
      ),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  SubmitOralSelfAssessment: ({ params, payload }) =>
    StudyRequestMapper.sessionKey(params).pipe(
      Effect.flatMap(key =>
        SubmitSelfAssessmentCommand.execute({
          ...key,
          position: params.position,
          oralRevisionId: payload.oralRevisionId,
          selfAssessment: payload.selfAssessment,
        }),
      ),
      Effect.flatMap(({ awardedXp, rewards, question, session }) =>
        sessionQuestionResponse(params.qualificationPathId)(question).pipe(
          Effect.map(signed => ({
            awardedXp,
            rewards: SharedResponseMapper.toResponse(rewards),
            question: signed,
            session: OralStudyResponseMapper.toSessionResponse(session),
          })),
        ),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        SessionQuestionNotFound: () => Effect.fail(new SessionQuestionNotFound()),
        SessionAlreadyEnded: () => Effect.fail(new StudySessionEnded()),
        QuestionRevisionWithdrawn: () => Effect.fail(new SessionQuestionWithdrawn()),
        OralRevisionNotInSession: () => Effect.fail(new InvalidOralSelfAssessment()),
        OralQuestionAlreadyAssessed: () => Effect.fail(new OralSelfAssessmentAlreadySubmitted()),
      }),
    ),
} satisfies Partial<GroupHandlers<'OralStudy'>>

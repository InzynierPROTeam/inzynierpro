import {
  SessionQuestionNotFound,
  SessionQuestionWithdrawn,
  StaleSessionPreview,
  StudySessionEnded,
  StudySessionNotFound,
} from '@inzpro/api-contracts/modules/learning/errors'
import {
  InvalidSessionAnswer,
  SessionAnswerAlreadySubmitted,
} from '@inzpro/api-contracts/modules/written-study/errors'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  favoritesStudySession,
  reviewStudySession,
  type StudySessionId,
  type StudySessionKind,
} from '@inzpro/domain/modules/learning/study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import * as SharedResponseMapper from '~backend/modules/gamification/http/SharedResponseMapper.js'
import {
  questionReferenceContents,
  type WithQuestionReferences,
  withWrittenQuestionReferences,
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
import * as OpenAssistanceCommand from '../application/session/OpenAssistanceCommand.js'
import * as StartStudySessionCommand from '../application/session/StartStudySessionCommand.js'
import * as SubmitAnswerCommand from '../application/session/SubmitAnswerCommand.js'
import type { SessionQuestion, StudySession } from '../domain/session/StudySession.js'
import {
  pathAccessDenied,
  documentNotFound,
  studySessionAlreadyStarted,
} from './StudyHandlerErrors.js'
import type { PathParams } from './StudyRequestMapper.js'
import * as StudyRequestMapper from './StudyRequestMapper.js'
import * as WrittenStudyResponseMapper from './WrittenStudyResponseMapper.js'

type SessionParams = PathParams & { readonly sessionId: StudySessionId }

const sessionKey = ({ sessionId, ...params }: SessionParams) =>
  Effect.map(StudyRequestMapper.pathKey(params), key => ({ ...key, sessionId }))

const sessionQuestionNotFound = () => Effect.fail(new SessionQuestionNotFound())

const studySessionNotFound = () => Effect.fail(new StudySessionNotFound())

const nullableSessionResponse = (found: Option.Option<StudySession>) =>
  Option.getOrNull(Option.map(found, WrittenStudyResponseMapper.toSessionResponse))

const signedSessionQuestionResponse = withContentAssetAddresses(
  ({ question, references }: WithQuestionReferences<SessionQuestion>) => [
    question.explanation,
    ...questionReferenceContents(references),
  ],
  WrittenStudyResponseMapper.toSessionQuestionResponse,
)

const sessionQuestionResponse = (pathId: QualificationPathId) => (question: SessionQuestion) =>
  withWrittenQuestionReferences(pathId)(question).pipe(
    Effect.flatMap(signedSessionQuestionResponse),
  )

const unfinishedSessionResponse = (
  params: PathParams,
  kind: StudySessionKind,
  documentId: Option.Option<ReferenceDocumentId>,
) =>
  StudyRequestMapper.pathKey(params).pipe(
    Effect.flatMap(key => GetUnfinishedSessionQuery.execute({ ...key, kind, documentId })),
    Effect.map(nullableSessionResponse),
    Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
  )

export const handlers = {
  GetSessionPreview: ({ params, query }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        GetSessionPreviewQuery.execute({
          ...key,
          documentId: Option.fromNullishOr(query.documentId),
          fromDocumentId: Option.fromNullishOr(query.fromDocumentId),
        }),
      ),
      Effect.map(Option.getOrNull),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  StartSession: ({ params, payload }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        StartStudySessionCommand.execute({
          ...key,
          documentId: payload.documentId,
          questionCount: payload.questionCount,
          questionSelection: payload.questionSelection,
        }).pipe(Effect.map(WrittenStudyResponseMapper.toSessionResponse)),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        StudyDocumentNotFound: () => documentNotFound,
        StaleSessionScope: () => Effect.fail(new StaleSessionPreview()),
        UnfinishedSessionExists: studySessionAlreadyStarted,
      }),
    ),
  GetReviewSession: ({ params, query }) =>
    unfinishedSessionResponse(params, reviewStudySession, Option.fromNullishOr(query.documentId)),
  GetFavoritesSession: ({ params, query }) =>
    unfinishedSessionResponse(
      params,
      favoritesStudySession,
      Option.fromNullishOr(query.documentId),
    ),
  GetLatestSession: ({ params, query }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        GetLatestSessionQuery.execute({
          ...key,
          documentId: Option.fromNullishOr(query.documentId),
        }),
      ),
      Effect.map(found =>
        Option.getOrNull(Option.flatMap(found, WrittenStudyResponseMapper.toLatestSessionResponse)),
      ),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  GetSession: ({ params }) =>
    sessionKey(params).pipe(
      Effect.flatMap(GetSessionQuery.execute),
      Effect.map(nullableSessionResponse),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  GetSessionSummary: ({ params }) =>
    sessionKey(params).pipe(
      Effect.flatMap(GetSessionSummaryQuery.execute),
      Effect.map(found =>
        Option.getOrNull(Option.map(found, WrittenStudyResponseMapper.toSessionSummaryResponse)),
      ),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  GetSessionNextStep: ({ params }) =>
    sessionKey(params).pipe(
      Effect.flatMap(GetSessionNextStepQuery.execute),
      Effect.map(found =>
        Option.getOrNull(
          Option.flatMap(found, WrittenStudyResponseMapper.toSessionNextStepResponse),
        ),
      ),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  GetSessionResults: ({ params, query }) =>
    sessionKey(params).pipe(
      Effect.flatMap(key => GetSessionResultsQuery.execute({ ...key, page: query })),
      Effect.map(page =>
        mapCursorPage(page, WrittenStudyResponseMapper.toSessionQuestionResultResponse),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  EndSession: ({ params }) =>
    sessionKey(params).pipe(
      Effect.flatMap(EndStudySessionCommand.execute),
      Effect.map(({ rewards, session }) => ({
        session: WrittenStudyResponseMapper.toSessionResponse(session),
        rewards: SharedResponseMapper.toResponse(rewards),
      })),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        StudySessionNotFound: studySessionNotFound,
      }),
    ),
  GetSessionQuestion: ({ params }) =>
    sessionKey(params).pipe(
      Effect.flatMap(key => GetSessionQuestionQuery.execute({ ...key, position: params.position })),
      Effect.flatMap(
        Option.match({
          onNone: () => Effect.succeed(null),
          onSome: sessionQuestionResponse(params.qualificationPathId),
        }),
      ),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  RecordSessionAssistance: ({ params, payload }) =>
    sessionKey(params).pipe(
      Effect.flatMap(key =>
        OpenAssistanceCommand.execute({
          ...key,
          position: params.position,
          kind: payload.kind,
        }),
      ),
      Effect.flatMap(sessionQuestionResponse(params.qualificationPathId)),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        SessionQuestionNotFound: sessionQuestionNotFound,
      }),
    ),
  SubmitSessionAnswer: ({ params, payload }) =>
    sessionKey(params).pipe(
      Effect.flatMap(key =>
        SubmitAnswerCommand.execute({
          ...key,
          position: params.position,
          questionRevisionId: payload.questionRevisionId,
          answerId: payload.answerId,
        }),
      ),
      Effect.flatMap(({ awardedXp, rewards, question, session }) =>
        sessionQuestionResponse(params.qualificationPathId)(question).pipe(
          Effect.map(signed => ({
            awardedXp,
            rewards: SharedResponseMapper.toResponse(rewards),
            question: signed,
            session: WrittenStudyResponseMapper.toSessionResponse(session),
          })),
        ),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        SessionQuestionNotFound: sessionQuestionNotFound,
        SessionAlreadyEnded: () => Effect.fail(new StudySessionEnded()),
        QuestionRevisionWithdrawn: () => Effect.fail(new SessionQuestionWithdrawn()),
        AnswerNotInQuestion: () => Effect.fail(new InvalidSessionAnswer()),
        QuestionAlreadyAnswered: () => Effect.fail(new SessionAnswerAlreadySubmitted()),
      }),
    ),
} satisfies Partial<GroupHandlers<'Study'>>

import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  explanationAssistanceKind,
  noteAssistanceKind,
  type SessionAssistanceKind,
} from '@inzpro/domain/modules/learning/study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { failTransaction } from '~backend/database/Transaction.js'
import { failUserLock } from '~backend/modules/identity/http/Errors.js'
import { withContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import {
  type WithQuestionReferences,
  withWrittenQuestionReferences,
} from '~backend/modules/learning-content/application/QuestionReferencesProjection.js'
import { failLearningContentRead } from '~backend/modules/learning-content/http/Errors.js'
import { questionReferenceContents } from '~backend/modules/learning-content/http/Mappers.js'
import { failXpRead, failXpWrite } from '~backend/modules/learning-xp/http/Errors.js'
import { toLearningRewardsDto } from '~backend/modules/learning-xp/http/Mappers.js'
import {
  failStudyRead,
  failStudyWrite,
  sessionQuestionNotFound,
  sessionQuestionWithdrawn,
  staleSessionPreview,
  studySessionEnded,
  studySessionNotFound,
} from '~backend/modules/learning/http/Errors.js'
import { failNotificationsWrite } from '~backend/modules/notifications/http/Errors.js'
import { pathAccessDenied, failPreparationRead } from '~backend/modules/preparation/http/Errors.js'
import { failStreakRead, failStreakWrite } from '~backend/modules/streak/http/Errors.js'
import { endSession } from '~backend/modules/written-study/application/EndSessionCommand.js'
import { getLatestSession } from '~backend/modules/written-study/application/LatestSessionQuery.js'
import {
  recordExplanationOpening,
  recordNoteOpening,
} from '~backend/modules/written-study/application/RecordAssistanceCommand.js'
import { getSessionNextStep } from '~backend/modules/written-study/application/SessionNextStepQuery.js'
import { getSession } from '~backend/modules/written-study/application/SessionQuery.js'
import { getSessionQuestion } from '~backend/modules/written-study/application/SessionQuestionQuery.js'
import { getSessionResults } from '~backend/modules/written-study/application/SessionResultsQuery.js'
import { getSessionSummary } from '~backend/modules/written-study/application/SessionSummaryQuery.js'
import { startSession } from '~backend/modules/written-study/application/StartSessionCommand.js'
import { submitAnswer } from '~backend/modules/written-study/application/SubmitAnswerCommand.js'
import type { SessionQuestion } from '~backend/modules/written-study/domain/StudySessionModel.js'
import {
  documentNotFound,
  invalidSessionAnswer,
  sessionAnswerAlreadySubmitted,
  studySessionAlreadyStarted,
} from '~backend/modules/written-study/http/Errors.js'
import {
  toLatestStudySessionDto,
  toSessionQuestionDto,
  toSessionQuestionResultDto,
  toStudySessionDto,
  toStudySessionSummaryDto,
  toSessionNextStepDto,
} from '~backend/modules/written-study/http/Mappers.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
} from '~backend/runtime/http/RateLimit.js'

const signedSessionQuestionDto = withContentAssetAddresses(
  ({ question, references }: WithQuestionReferences<SessionQuestion>) => [
    question.explanation,
    ...questionReferenceContents(references),
  ],
  toSessionQuestionDto,
)

const sessionQuestionDto = (pathId: QualificationPathId) => (question: SessionQuestion) =>
  withWrittenQuestionReferences(pathId)(question).pipe(Effect.flatMap(signedSessionQuestionDto))

const assistanceRecords = {
  [explanationAssistanceKind]: recordExplanationOpening,
  [noteAssistanceKind]: recordNoteOpening,
} satisfies Record<SessionAssistanceKind, typeof recordExplanationOpening>

export const sessionHandlers = {
  StartSession: ({ params, payload }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          startSession(
            user.id,
            params.qualificationPathId,
            payload.documentId,
            payload.questionCount,
            payload.questionSelection,
          ),
        ),
      ),
      Effect.map(toStudySessionDto),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        UserLockError: failUserLock,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        StudyWriteError: failStudyWrite,
        StudyDocumentNotFound: () => documentNotFound,
        StaleSessionScope: () => staleSessionPreview,
        UnfinishedSessionExists: studySessionAlreadyStarted,
        TransactionError: failTransaction,
      }),
    ),
  GetLatestSession: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getLatestSession(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(query.documentId),
          ),
        ),
      ),
      Effect.map(Option.flatMap(toLatestStudySessionDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
      }),
    ),
  GetSession: ({ params }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getSession(user.id, params.qualificationPathId, params.sessionId),
        ),
      ),
      Effect.map(Option.map(toStudySessionDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
      }),
    ),
  GetSessionSummary: ({ params }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getSessionSummary(user.id, params.qualificationPathId, params.sessionId),
        ),
      ),
      Effect.map(Option.map(toStudySessionSummaryDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
      }),
    ),
  GetSessionNextStep: ({ params }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getSessionNextStep(user.id, params.qualificationPathId, params.sessionId),
        ),
      ),
      Effect.map(Option.flatMap(toSessionNextStepDto)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
      }),
    ),
  GetSessionResults: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getSessionResults(user.id, params.qualificationPathId, params.sessionId, query),
        ),
      ),
      Effect.map(page => mapCursorPage(page, toSessionQuestionResultDto)),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  EndSession: ({ params }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          endSession(user.id, params.qualificationPathId, params.sessionId),
        ),
      ),
      Effect.map(({ session, rewards }) => ({
        session: toStudySessionDto(session),
        rewards: toLearningRewardsDto(rewards),
      })),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        UserLockError: failUserLock,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        StudyWriteError: failStudyWrite,
        StudySessionMissing: () => studySessionNotFound,
        TransactionError: failTransaction,
        XpReadError: failXpRead,
        XpWriteError: failXpWrite,
        NotificationsWriteError: failNotificationsWrite,
      }),
    ),
  GetSessionQuestion: ({ params }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getSessionQuestion(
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
          onSome: sessionQuestionDto(params.qualificationPathId),
        }),
      ),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        LearningContentReadError: failLearningContentRead,
      }),
    ),
  RecordSessionAssistance: ({ params, payload }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          assistanceRecords[payload.kind](
            user.id,
            params.qualificationPathId,
            params.sessionId,
            params.position,
          ),
        ),
      ),
      Effect.flatMap(sessionQuestionDto(params.qualificationPathId)),
      Effect.catchTags({
        LearningContentReadError: failLearningContentRead,
        PreparationReadError: failPreparationRead,
        UserLockError: failUserLock,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        StudyWriteError: failStudyWrite,
        SessionQuestionMissing: () => sessionQuestionNotFound,
        TransactionError: failTransaction,
      }),
    ),
  SubmitSessionAnswer: ({ params, payload }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          submitAnswer(
            user.id,
            params.qualificationPathId,
            params.sessionId,
            params.position,
            payload.questionRevisionId,
            payload.answerId,
          ),
        ),
      ),
      Effect.flatMap(({ question, session, awardedXp, rewards }) =>
        Effect.map(sessionQuestionDto(params.qualificationPathId)(question), questionDto => ({
          awardedXp,
          rewards: toLearningRewardsDto(rewards),
          question: questionDto,
          session: toStudySessionDto(session),
        })),
      ),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        UserLockError: failUserLock,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        StudyWriteError: failStudyWrite,
        SessionQuestionMissing: () => sessionQuestionNotFound,
        SessionAlreadyEnded: () => studySessionEnded,
        QuestionRevisionWithdrawn: () => sessionQuestionWithdrawn,
        AnswerNotInQuestion: () => invalidSessionAnswer,
        QuestionAlreadyAnswered: () => sessionAnswerAlreadySubmitted,
        LearningContentReadError: failLearningContentRead,
        StreakReadError: failStreakRead,
        StreakWriteError: failStreakWrite,
        XpReadError: failXpRead,
        XpWriteError: failXpWrite,
        NotificationsWriteError: failNotificationsWrite,
        TransactionError: failTransaction,
      }),
    ),
} satisfies {
  StartSession: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.StartSession,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.StartSession>,
    unknown
  >
  GetLatestSession: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.GetLatestSession,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.GetLatestSession>,
    unknown
  >
  GetSession: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.GetSession,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.GetSession>,
    unknown
  >
  GetSessionSummary: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.GetSessionSummary,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.GetSessionSummary>,
    unknown
  >
  GetSessionNextStep: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.GetSessionNextStep,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.GetSessionNextStep>,
    unknown
  >
  GetSessionResults: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.GetSessionResults,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.GetSessionResults>,
    unknown
  >
  EndSession: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.EndSession,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.EndSession>,
    unknown
  >
  GetSessionQuestion: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.GetSessionQuestion,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.GetSessionQuestion>,
    unknown
  >
  RecordSessionAssistance: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.RecordSessionAssistance,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.RecordSessionAssistance>,
    unknown
  >
  SubmitSessionAnswer: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.SubmitSessionAnswer,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.SubmitSessionAnswer>,
    unknown
  >
}

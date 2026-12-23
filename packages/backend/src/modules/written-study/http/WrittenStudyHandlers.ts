import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import {
  DailyPlanSettingsConflict,
  InvalidDailyPlanSettings,
} from '@inzpro/api-contracts/modules/daily-plan/errors'
import {
  QuestionNotFound,
  SessionQuestionNotFound,
  SessionQuestionWithdrawn,
  StaleSessionPreview,
  StudySessionEnded,
  StudySessionNotFound,
} from '@inzpro/api-contracts/modules/learning/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import {
  DocumentNotFound,
  InvalidSessionAnswer,
  SessionAnswerAlreadySubmitted,
  StudySessionAlreadyStarted,
} from '@inzpro/api-contracts/modules/written-study/errors'
import { utcIsoDateTimeToDateTimeUtc } from '@inzpro/domain/common/date-time'
import { targetDatePlanPreference } from '@inzpro/domain/modules/daily-plan/daily-plan'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import {
  favoritesStudySession,
  reviewStudySession,
  type StudySessionId,
  type StudySessionKind,
} from '@inzpro/domain/modules/learning/study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import {
  questionReferenceContents,
  type WithQuestionReferences,
  withWrittenQuestionReferences,
} from '~backend/modules/learning-content/public.js'
import * as SharedDailyPlanResponseMapper from '~backend/modules/learning/http/SharedDailyPlanResponseMapper.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as ChangeDailyPlanSettingsCommand from '../application/ChangeDailyPlanSettingsCommand.js'
import * as ClearQuestionNoteCommand from '../application/ClearQuestionNoteCommand.js'
import * as EndStudySessionCommand from '../application/EndStudySessionCommand.js'
import * as GetDocumentQuery from '../application/GetDocumentQuery.js'
import * as GetDocumentQuestionsQuery from '../application/GetDocumentQuestionsQuery.js'
import * as GetDocumentsQuery from '../application/GetDocumentsQuery.js'
import * as GetFavoriteQuestionsQuery from '../application/GetFavoriteQuestionsQuery.js'
import * as GetFavoritesPreviewQuery from '../application/GetFavoritesPreviewQuery.js'
import * as GetLatestSessionQuery from '../application/GetLatestSessionQuery.js'
import * as GetQuestionDetailsQuery from '../application/GetQuestionDetailsQuery.js'
import * as GetQuestionNotesQuery from '../application/GetQuestionNotesQuery.js'
import * as GetReviewPreviewQuery from '../application/GetReviewPreviewQuery.js'
import * as GetSessionNextStepQuery from '../application/GetSessionNextStepQuery.js'
import * as GetSessionPreviewQuery from '../application/GetSessionPreviewQuery.js'
import * as GetSessionQuery from '../application/GetSessionQuery.js'
import * as GetSessionQuestionQuery from '../application/GetSessionQuestionQuery.js'
import * as GetSessionResultsQuery from '../application/GetSessionResultsQuery.js'
import * as GetSessionSummaryQuery from '../application/GetSessionSummaryQuery.js'
import * as GetUnfinishedSessionQuery from '../application/GetUnfinishedSessionQuery.js'
import * as MarkFavoriteCommand from '../application/MarkFavoriteCommand.js'
import * as OpenAssistanceCommand from '../application/OpenAssistanceCommand.js'
import * as OpenDailyPlanCommand from '../application/OpenDailyPlanCommand.js'
import * as SaveQuestionNoteCommand from '../application/SaveQuestionNoteCommand.js'
import * as StartFavoritesSessionCommand from '../application/StartFavoritesSessionCommand.js'
import * as StartReviewSessionCommand from '../application/StartReviewSessionCommand.js'
import * as StartStudySessionCommand from '../application/StartStudySessionCommand.js'
import * as StoredStudySession from '../application/StoredStudySession.js'
import * as SubmitAnswerCommand from '../application/SubmitAnswerCommand.js'
import * as UnmarkFavoriteCommand from '../application/UnmarkFavoriteCommand.js'
import type { UnfinishedSessionExists } from '../application/WrittenStudyErrors.js'
import type { QuestionDetails } from '../domain/QuestionDetails.js'
import type { SessionQuestion, StudySession } from '../domain/StudySession.js'
import * as WrittenStudyResponseMapper from './WrittenStudyResponseMapper.js'

type PathParams = { readonly qualificationPathId: QualificationPathId }

type SessionParams = PathParams & { readonly sessionId: StudySessionId }

const pathKey = ({ qualificationPathId }: PathParams) =>
  Effect.map(CurrentUser, user => ({ userId: user.id, pathId: qualificationPathId }))

const sessionKey = ({ sessionId, ...params }: SessionParams) =>
  Effect.map(pathKey(params), key => ({ ...key, sessionId }))

const pathAccessDenied = () => Effect.fail(new PathAccessDenied())
const documentNotFound = () => Effect.fail(new DocumentNotFound())
const questionNotFound = () => Effect.fail(new QuestionNotFound())
const sessionQuestionNotFound = () => Effect.fail(new SessionQuestionNotFound())
const studySessionNotFound = () => Effect.fail(new StudySessionNotFound())

const studySessionAlreadyStarted = ({ sessionId, currentPosition }: UnfinishedSessionExists) =>
  Effect.fail(new StudySessionAlreadyStarted({ sessionId, currentPosition }))

type WrittenSessionKey = Effect.Success<ReturnType<typeof sessionKey>>

const currentSession = <E>(key: WrittenSessionKey, whenRemoved: () => Effect.Effect<never, E>) =>
  GetSessionQuery.execute(key).pipe(
    Effect.flatMap(
      Option.match({
        onNone: whenRemoved,
        onSome: session => Effect.succeed(WrittenStudyResponseMapper.toSessionResponse(session)),
      }),
    ),
  )

const startedSession = (key: WrittenSessionKey) =>
  StoredStudySession.readStoredStudySession(key).pipe(
    Effect.map(WrittenStudyResponseMapper.toSessionResponse),
  )

const nullableSession = (found: Option.Option<StudySession>) =>
  Option.getOrNull(Option.map(found, WrittenStudyResponseMapper.toSessionResponse))

const signedSessionQuestion = withContentAssetAddresses(
  ({ question, references }: WithQuestionReferences<SessionQuestion>) => [
    question.explanation,
    ...questionReferenceContents(references),
  ],
  WrittenStudyResponseMapper.toSessionQuestionResponse,
)

const sessionQuestionResponse = (pathId: QualificationPathId) => (question: SessionQuestion) =>
  withWrittenQuestionReferences(pathId)(question).pipe(Effect.flatMap(signedSessionQuestion))

const signedQuestionDetails = withContentAssetAddresses(
  ({ question, references }: WithQuestionReferences<QuestionDetails>) => [
    question.explanation,
    ...questionReferenceContents(references),
  ],
  WrittenStudyResponseMapper.toQuestionDetailsResponse,
)

const questionDetailsResponse = (pathId: QualificationPathId) => (details: QuestionDetails) =>
  withWrittenQuestionReferences(pathId)(details).pipe(Effect.flatMap(signedQuestionDetails))

const unfinishedSession = (
  params: PathParams,
  kind: StudySessionKind,
  documentId: Option.Option<ReferenceDocumentId>,
) =>
  pathKey(params).pipe(
    Effect.flatMap(key => GetUnfinishedSessionQuery.execute({ ...key, kind, documentId })),
    Effect.map(nullableSession),
    Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
  )

export const layer = HttpApiBuilder.group(ServerApi, 'Study', handlers =>
  handlers
    .handle('GetDocuments', ({ params, query }) =>
      pathKey(params).pipe(
        Effect.flatMap(key => GetDocumentsQuery.execute({ ...key, page: query })),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetDocument', ({ params }) =>
      pathKey(params).pipe(
        Effect.flatMap(key => GetDocumentQuery.execute({ ...key, documentId: params.documentId })),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          StudyDocumentNotFound: documentNotFound,
        }),
      ),
    )
    .handle('GetDocumentQuestions', ({ params, query }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          GetDocumentQuestionsQuery.execute({
            ...key,
            documentId: params.documentId,
            page: query,
          }),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetSessionPreview', ({ params, query }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          GetSessionPreviewQuery.execute({
            ...key,
            documentId: Option.fromNullishOr(query.documentId),
            fromDocumentId: Option.fromNullishOr(query.fromDocumentId),
          }),
        ),
        Effect.map(Option.getOrNull),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('StartSession', ({ params, payload }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          StartStudySessionCommand.execute({
            ...key,
            documentId: payload.documentId,
            questionCount: payload.questionCount,
            questionSelection: payload.questionSelection,
          }).pipe(Effect.flatMap(sessionId => startedSession({ ...key, sessionId }))),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          StudyDocumentNotFound: documentNotFound,
          StaleSessionScope: () => Effect.fail(new StaleSessionPreview()),
          UnfinishedSessionExists: studySessionAlreadyStarted,
        }),
      ),
    )
    .handle('GetLatestSession', ({ params, query }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          GetLatestSessionQuery.execute({
            ...key,
            documentId: Option.fromNullishOr(query.documentId),
          }),
        ),
        Effect.map(found =>
          Option.getOrNull(
            Option.flatMap(found, WrittenStudyResponseMapper.toLatestSessionResponse),
          ),
        ),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('GetSession', ({ params }) =>
      sessionKey(params).pipe(
        Effect.flatMap(GetSessionQuery.execute),
        Effect.map(nullableSession),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('GetSessionSummary', ({ params }) =>
      sessionKey(params).pipe(
        Effect.flatMap(GetSessionSummaryQuery.execute),
        Effect.map(found =>
          Option.getOrNull(Option.map(found, WrittenStudyResponseMapper.toSessionSummaryResponse)),
        ),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('GetSessionNextStep', ({ params }) =>
      sessionKey(params).pipe(
        Effect.flatMap(GetSessionNextStepQuery.execute),
        Effect.map(found =>
          Option.getOrNull(
            Option.flatMap(found, WrittenStudyResponseMapper.toSessionNextStepResponse),
          ),
        ),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('GetSessionResults', ({ params, query }) =>
      sessionKey(params).pipe(
        Effect.flatMap(key => GetSessionResultsQuery.execute({ ...key, page: query })),
        Effect.map(page =>
          mapCursorPage(page, WrittenStudyResponseMapper.toSessionQuestionResultResponse),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('EndSession', ({ params }) =>
      sessionKey(params).pipe(
        Effect.flatMap(key =>
          Effect.gen(function* () {
            const rewards = yield* EndStudySessionCommand.execute(key)
            const session = yield* currentSession(key, studySessionNotFound)

            return { session, rewards: WrittenStudyResponseMapper.toRewardsResponse(rewards) }
          }),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          StudySessionMissing: studySessionNotFound,
        }),
      ),
    )
    .handle('GetSessionQuestion', ({ params }) =>
      sessionKey(params).pipe(
        Effect.flatMap(key =>
          GetSessionQuestionQuery.execute({ ...key, position: params.position }),
        ),
        Effect.flatMap(
          Option.match({
            onNone: () => Effect.succeed(null),
            onSome: sessionQuestionResponse(params.qualificationPathId),
          }),
        ),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('RecordSessionAssistance', ({ params, payload }) =>
      sessionKey(params).pipe(
        Effect.flatMap(key =>
          Effect.gen(function* () {
            const input = { ...key, position: params.position }
            yield* OpenAssistanceCommand.execute({ ...input, kind: payload.kind })
            const found = yield* GetSessionQuestionQuery.execute(input)

            if (Option.isNone(found)) {
              return yield* sessionQuestionNotFound()
            }

            return yield* sessionQuestionResponse(params.qualificationPathId)(found.value)
          }),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          SessionQuestionMissing: sessionQuestionNotFound,
        }),
      ),
    )
    .handle('SubmitSessionAnswer', ({ params, payload }) =>
      sessionKey(params).pipe(
        Effect.flatMap(key =>
          Effect.gen(function* () {
            const input = { ...key, position: params.position }

            const { awardedXp, rewards } = yield* SubmitAnswerCommand.execute({
              ...input,
              questionRevisionId: payload.questionRevisionId,
              answerId: payload.answerId,
            })

            const found = yield* GetSessionQuestionQuery.execute(input)

            if (Option.isNone(found)) {
              return yield* sessionQuestionNotFound()
            }

            const question = yield* sessionQuestionResponse(params.qualificationPathId)(found.value)
            const session = yield* currentSession(key, sessionQuestionNotFound)

            return {
              awardedXp,
              rewards: WrittenStudyResponseMapper.toRewardsResponse(rewards),
              question,
              session,
            }
          }),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          SessionQuestionMissing: sessionQuestionNotFound,
          SessionAlreadyEnded: () => Effect.fail(new StudySessionEnded()),
          QuestionRevisionWithdrawn: () => Effect.fail(new SessionQuestionWithdrawn()),
          AnswerNotInQuestion: () => Effect.fail(new InvalidSessionAnswer()),
          QuestionAlreadyAnswered: () => Effect.fail(new SessionAnswerAlreadySubmitted()),
        }),
      ),
    )
    .handle('GetReviewPreview', ({ params, query }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          GetReviewPreviewQuery.execute({
            ...key,
            documentId: Option.fromNullishOr(query.documentId),
          }),
        ),
        Effect.map(found =>
          Option.getOrNull(Option.map(found, WrittenStudyResponseMapper.toReviewPreviewResponse)),
        ),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('GetReviewSession', ({ params, query }) =>
      unfinishedSession(params, reviewStudySession, Option.fromNullishOr(query.documentId)),
    )
    .handle('StartReviewSession', ({ params, payload }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          StartReviewSessionCommand.execute({
            ...key,
            documentId: Option.fromNullishOr(payload.documentId),
            questionCount: payload.questionCount,
          }).pipe(Effect.flatMap(sessionId => startedSession({ ...key, sessionId }))),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          StudyDocumentNotFound: documentNotFound,
          StaleSessionScope: () => Effect.fail(new StaleSessionPreview()),
          UnfinishedSessionExists: studySessionAlreadyStarted,
        }),
      ),
    )
    .handle('GetDailyPlan', ({ params }) =>
      pathKey(params).pipe(
        Effect.flatMap(OpenDailyPlanCommand.execute),
        Effect.map(SharedDailyPlanResponseMapper.toResponse),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('ChangeDailyPlanSettings', ({ params, payload }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          ChangeDailyPlanSettingsCommand.execute({
            ...key,
            change: {
              preference:
                payload.preference.mode === targetDatePlanPreference
                  ? {
                      mode: payload.preference.mode,
                      targetDate: utcIsoDateTimeToDateTimeUtc(payload.preference.targetDate),
                    }
                  : payload.preference,
              expectedVersion: payload.expectedVersion,
            },
          }),
        ),
        Effect.map(SharedDailyPlanResponseMapper.toResponse),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          StaleDailyPlanSettings: () => Effect.fail(new DailyPlanSettingsConflict()),
          InvalidPlanPreference: () => Effect.fail(new InvalidDailyPlanSettings()),
        }),
      ),
    )
    .handle('MarkFavoriteQuestion', ({ params }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          MarkFavoriteCommand.execute({ ...key, questionId: params.questionId }),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          QuestionNotOnPath: questionNotFound,
        }),
      ),
    )
    .handle('UnmarkFavoriteQuestion', ({ params }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          UnmarkFavoriteCommand.execute({ ...key, questionId: params.questionId }),
        ),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('GetFavoriteQuestions', ({ params, query }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          GetFavoriteQuestionsQuery.execute({
            ...key,
            documentId: Option.fromNullishOr(query.documentId),
            page: query,
          }),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetFavoritesPreview', ({ params, query }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          GetFavoritesPreviewQuery.execute({
            ...key,
            documentId: Option.fromNullishOr(query.documentId),
          }),
        ),
        Effect.map(found =>
          Option.getOrNull(
            Option.map(found, WrittenStudyResponseMapper.toFavoritesPreviewResponse),
          ),
        ),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('GetFavoritesSession', ({ params, query }) =>
      unfinishedSession(params, favoritesStudySession, Option.fromNullishOr(query.documentId)),
    )
    .handle('StartFavoritesSession', ({ params, payload }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          StartFavoritesSessionCommand.execute({
            ...key,
            documentId: Option.fromNullishOr(payload.documentId),
            questionCount: payload.questionCount,
          }).pipe(Effect.flatMap(sessionId => startedSession({ ...key, sessionId }))),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          StudyDocumentNotFound: documentNotFound,
          StaleSessionScope: () => Effect.fail(new StaleSessionPreview()),
          UnfinishedSessionExists: studySessionAlreadyStarted,
        }),
      ),
    )
    .handle('GetQuestionNotes', ({ params, query }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          GetQuestionNotesQuery.execute({
            ...key,
            documentId: Option.fromNullishOr(query.documentId),
            page: query,
          }),
        ),
        Effect.map(page =>
          mapCursorPage(page, WrittenStudyResponseMapper.toQuestionNoteItemResponse),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('SaveQuestionNote', ({ params, payload }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          SaveQuestionNoteCommand.execute({
            ...key,
            questionId: params.questionId,
            text: payload.text,
          }),
        ),
        Effect.map(WrittenStudyResponseMapper.toQuestionNoteResultResponse),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          QuestionNotOnPath: questionNotFound,
        }),
      ),
    )
    .handle('ClearQuestionNote', ({ params }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          ClearQuestionNoteCommand.execute({ ...key, questionId: params.questionId }),
        ),
        Effect.map(WrittenStudyResponseMapper.toQuestionNoteResultResponse),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('GetQuestionDetails', ({ params }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          GetQuestionDetailsQuery.execute({ ...key, questionId: params.questionId }),
        ),
        Effect.flatMap(questionDetailsResponse(params.qualificationPathId)),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          QuestionNotOnPath: questionNotFound,
        }),
      ),
    ),
)

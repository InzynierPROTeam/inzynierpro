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
import {
  DistrictChamberNotChosen,
  InvalidOralQuizSelection,
  InvalidOralSelfAssessment,
  OralCategoryNotFound,
  OralQuizCheckAlreadyAnswered,
  OralQuizCheckNotFound,
  OralQuizCheckWithdrawn,
  OralQuizFormatUnsupported,
  OralQuizUnavailable,
  OralSelfAssessmentAlreadySubmitted,
  OralSessionAlreadyStarted,
} from '@inzpro/api-contracts/modules/oral-study/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { utcIsoDateTimeToDateTimeUtc } from '@inzpro/domain/common/date-time'
import { targetDatePlanPreference } from '@inzpro/domain/modules/daily-plan/daily-plan'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { OralQuestionCategoryId } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  favoritesStudySession,
  reviewStudySession,
  type StudySessionKind,
} from '@inzpro/domain/modules/learning/study-session'
import { pathOralQuestionScope } from '@inzpro/domain/modules/oral-study/oral-study-session'
import type { OralStudySessionId } from '@inzpro/domain/modules/oral-study/oral-study-session'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import * as SharedResponseMapper from '~backend/modules/gamification/http/SharedResponseMapper.js'
import {
  questionReferenceContents,
  type WithQuestionReferences,
  withOralQuestionReferences,
} from '~backend/modules/learning-content/public.js'
import * as SharedDailyPlanResponseMapper from '~backend/modules/learning/http/SharedDailyPlanResponseMapper.js'
import * as SharedQuestionNoteResponseMapper from '~backend/modules/learning/http/SharedQuestionNoteResponseMapper.js'
import type { QuestionNote } from '~backend/modules/learning/public.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import {
  withContentAssetAddresses,
  withPageContentAssetAddresses,
} from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as GetReviewPreviewQuery from '../application/GetReviewPreviewQuery.js'
import * as ChangeDailyPlanSettingsCommand from '../application/material/ChangeDailyPlanSettingsCommand.js'
import * as GetCategoriesQuery from '../application/material/GetCategoriesQuery.js'
import * as GetCategoryQuery from '../application/material/GetCategoryQuery.js'
import * as GetCategoryQuestionsQuery from '../application/material/GetCategoryQuestionsQuery.js'
import * as GetQuestionDetailsQuery from '../application/material/GetQuestionDetailsQuery.js'
import * as OpenDailyPlanCommand from '../application/material/OpenDailyPlanCommand.js'
import type { UnfinishedSessionExists } from '../application/OralStudyErrors.js'
import * as ClearQuestionNoteCommand from '../application/personal/ClearQuestionNoteCommand.js'
import * as GetFavoriteQuestionsQuery from '../application/personal/GetFavoriteQuestionsQuery.js'
import * as GetFavoritesPreviewQuery from '../application/personal/GetFavoritesPreviewQuery.js'
import * as GetQuestionNotesQuery from '../application/personal/GetQuestionNotesQuery.js'
import * as MarkFavoriteCommand from '../application/personal/MarkFavoriteCommand.js'
import * as SaveQuestionNoteCommand from '../application/personal/SaveQuestionNoteCommand.js'
import * as StartFavoritesSessionCommand from '../application/personal/StartFavoritesSessionCommand.js'
import * as UnmarkFavoriteCommand from '../application/personal/UnmarkFavoriteCommand.js'
import * as AnswerQuizCheckCommand from '../application/quiz/AnswerQuizCheckCommand.js'
import * as GetQuizChecksQuery from '../application/quiz/GetQuizChecksQuery.js'
import * as GetSessionQuizQuery from '../application/quiz/GetSessionQuizQuery.js'
import * as StartSessionQuizCommand from '../application/quiz/StartSessionQuizCommand.js'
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
import * as StartReviewSessionCommand from '../application/StartReviewSessionCommand.js'
import type { QuestionDetails } from '../domain/QuestionDetails.js'
import type { QuizCheck } from '../domain/SessionQuiz.js'
import type { SessionQuestion } from '../domain/StudySession.js'
import * as OralStudyResponseMapper from './OralStudyResponseMapper.js'

type PathParams = { readonly qualificationPathId: QualificationPathId }

type SessionParams = PathParams & { readonly sessionId: OralStudySessionId }

const pathKey = ({ qualificationPathId }: PathParams) =>
  Effect.map(CurrentUser, user => ({ userId: user.id, pathId: qualificationPathId }))

const sessionKey = (params: SessionParams) =>
  Effect.map(pathKey(params), key => ({ ...key, sessionId: params.sessionId }))

const pathAccessDenied = () => Effect.fail(new PathAccessDenied())

const categoryNotFound = () => Effect.fail(new OralCategoryNotFound())

const districtChamberNotChosen = () => Effect.fail(new DistrictChamberNotChosen())

const staleSessionPreview = () => Effect.fail(new StaleSessionPreview())

const studySessionNotFound = () => Effect.fail(new StudySessionNotFound())

const questionNotFound = () => Effect.fail(new QuestionNotFound())

const studySessionAlreadyStarted = ({ sessionId, currentPosition }: UnfinishedSessionExists) =>
  Effect.fail(new OralSessionAlreadyStarted({ sessionId, currentPosition }))

const nullableSession = Option.match({
  onNone: () => null,
  onSome: OralStudyResponseMapper.toSessionResponse,
})

const noteResponse = ({
  questionId,
  note,
}: {
  readonly questionId: OralQuestionId
  readonly note: Option.Option<QuestionNote>
}) => ({
  questionId,
  note: Option.match(note, {
    onNone: () => null,
    onSome: SharedQuestionNoteResponseMapper.toResponse,
  }),
})

const signedSessionQuestion = withContentAssetAddresses(
  ({ question, references }: WithQuestionReferences<SessionQuestion>) => [
    question.body,
    question.answer,
    ...questionReferenceContents(references),
  ],
  OralStudyResponseMapper.toSessionQuestionResponse,
)

const sessionQuestionResponse = (pathId: QualificationPathId) => (question: SessionQuestion) =>
  withOralQuestionReferences(pathId)(question).pipe(Effect.flatMap(signedSessionQuestion))

const signedQuestionDetails = withContentAssetAddresses(
  ({ question, references }: WithQuestionReferences<QuestionDetails>) => [
    question.body,
    question.answer,
    ...questionReferenceContents(references),
  ],
  OralStudyResponseMapper.toQuestionDetailsResponse,
)

const questionDetailsResponse = (pathId: QualificationPathId) => (details: QuestionDetails) =>
  withOralQuestionReferences(pathId)(details).pipe(Effect.flatMap(signedQuestionDetails))

const signedQuizCheck = withContentAssetAddresses(
  (check: QuizCheck) => OralStudyResponseMapper.revealedQuizCheckContents([check]),
  OralStudyResponseMapper.toQuizCheckResponse,
)

const unfinishedSession = (
  params: PathParams,
  kind: StudySessionKind,
  categoryId: Option.Option<OralQuestionCategoryId>,
) =>
  pathKey(params).pipe(
    Effect.flatMap(key => GetUnfinishedSessionQuery.execute({ ...key, kind, categoryId })),
    Effect.map(nullableSession),
    Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
  )

export const layer = HttpApiBuilder.group(ServerApi, 'OralStudy', handlers =>
  handlers
    .handle('GetOralMaterials', ({ params, query }) =>
      pathKey(params).pipe(
        Effect.flatMap(key => GetCategoriesQuery.execute({ ...key, page: query })),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetOralCategory', ({ params }) =>
      pathKey(params).pipe(
        Effect.flatMap(key => GetCategoryQuery.execute({ ...key, categoryId: params.categoryId })),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          StudyCategoryNotFound: categoryNotFound,
        }),
      ),
    )
    .handle('GetOralCategoryQuestions', ({ params, query }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          GetCategoryQuestionsQuery.execute({
            ...key,
            categoryId: params.categoryId,
            page: query,
          }),
        ),
        Effect.flatMap(
          withPageContentAssetAddresses(
            question => [question.body],
            OralStudyResponseMapper.toCategoryQuestionResponse,
          ),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetOralSessionPreview', ({ params, query }) =>
      pathKey(params).pipe(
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
          PathPermissionDenied: pathAccessDenied,
          DistrictChamberNotChosen: districtChamberNotChosen,
        }),
      ),
    )
    .handle('StartOralSession', ({ params, payload }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          StartStudySessionCommand.execute({
            ...key,
            categoryId: payload.categoryId,
            questionCount: payload.questionCount,
            questionScope: payload.questionScope ?? pathOralQuestionScope,
          }),
        ),
        Effect.map(OralStudyResponseMapper.toSessionResponse),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          DistrictChamberNotChosen: districtChamberNotChosen,
          StudyCategoryNotFound: categoryNotFound,
          StaleSessionScope: staleSessionPreview,
          UnfinishedSessionExists: studySessionAlreadyStarted,
        }),
      ),
    )
    .handle('GetLatestOralSession', ({ params, query }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          GetLatestSessionQuery.execute({
            ...key,
            categoryId: Option.fromNullishOr(query.categoryId),
          }),
        ),
        Effect.map(nullableSession),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('GetOralSession', ({ params }) =>
      sessionKey(params).pipe(
        Effect.flatMap(GetSessionQuery.execute),
        Effect.map(nullableSession),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('GetOralSessionNextStep', ({ params }) =>
      sessionKey(params).pipe(
        Effect.flatMap(GetSessionNextStepQuery.execute),
        Effect.map(Option.map(OralStudyResponseMapper.toSessionNextStepResponse)),
        Effect.map(Option.getOrNull),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('GetOralSessionSummary', ({ params }) =>
      sessionKey(params).pipe(
        Effect.flatMap(GetSessionSummaryQuery.execute),
        Effect.map(Option.map(OralStudyResponseMapper.toSessionSummaryResponse)),
        Effect.map(Option.getOrNull),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('GetOralSessionResults', ({ params, query }) =>
      sessionKey(params).pipe(
        Effect.flatMap(key => GetSessionResultsQuery.execute({ ...key, page: query })),
        Effect.map(page =>
          mapCursorPage(page, OralStudyResponseMapper.toSessionQuestionResultResponse),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('EndOralSession', ({ params }) =>
      sessionKey(params).pipe(
        Effect.flatMap(EndStudySessionCommand.execute),
        Effect.map(({ session, rewards }) => ({
          session: OralStudyResponseMapper.toSessionResponse(session),
          rewards: SharedResponseMapper.toResponse(rewards),
        })),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          StudySessionNotFound: studySessionNotFound,
        }),
      ),
    )
    .handle('GetOralSessionQuestion', ({ params }) =>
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
    .handle('SubmitOralSelfAssessment', ({ params, payload }) =>
      sessionKey(params).pipe(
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
          PathPermissionDenied: pathAccessDenied,
          SessionQuestionNotFound: () => Effect.fail(new SessionQuestionNotFound()),
          SessionAlreadyEnded: () => Effect.fail(new StudySessionEnded()),
          QuestionRevisionWithdrawn: () => Effect.fail(new SessionQuestionWithdrawn()),
          OralRevisionNotInSession: () => Effect.fail(new InvalidOralSelfAssessment()),
          OralQuestionAlreadyAssessed: () => Effect.fail(new OralSelfAssessmentAlreadySubmitted()),
        }),
      ),
    )
    .handle('GetOralReviewPreview', ({ params, query }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          GetReviewPreviewQuery.execute({
            ...key,
            categoryId: Option.fromNullishOr(query.categoryId),
            questionScope: query.questionScope ?? pathOralQuestionScope,
          }),
        ),
        Effect.map(Option.map(OralStudyResponseMapper.toReviewPreviewResponse)),
        Effect.map(Option.getOrNull),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          DistrictChamberNotChosen: districtChamberNotChosen,
        }),
      ),
    )
    .handle('GetOralReviewSession', ({ params, query }) =>
      unfinishedSession(params, reviewStudySession, Option.fromNullishOr(query.categoryId)),
    )
    .handle('StartOralReviewSession', ({ params, payload }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          StartReviewSessionCommand.execute({
            ...key,
            categoryId: Option.fromNullishOr(payload.categoryId),
            questionCount: payload.questionCount,
            questionScope: payload.questionScope ?? pathOralQuestionScope,
          }),
        ),
        Effect.map(OralStudyResponseMapper.toSessionResponse),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          DistrictChamberNotChosen: districtChamberNotChosen,
          StudyCategoryNotFound: categoryNotFound,
          StaleSessionScope: staleSessionPreview,
          UnfinishedSessionExists: studySessionAlreadyStarted,
        }),
      ),
    )
    .handle('GetOralFavoriteQuestions', ({ params, query }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          GetFavoriteQuestionsQuery.execute({
            ...key,
            categoryId: Option.fromNullishOr(query.categoryId),
            page: query,
          }),
        ),
        Effect.flatMap(
          withPageContentAssetAddresses(
            question => [question.body],
            OralStudyResponseMapper.toFavoriteQuestionResponse,
          ),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('UnmarkOralFavoriteQuestion', ({ params }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          UnmarkFavoriteCommand.execute({ ...key, questionId: params.questionId }),
        ),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('MarkOralFavoriteQuestion', ({ params }) =>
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
    .handle('GetOralFavoritesPreview', ({ params, query }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          GetFavoritesPreviewQuery.execute({
            ...key,
            categoryId: Option.fromNullishOr(query.categoryId),
          }),
        ),
        Effect.map(Option.map(OralStudyResponseMapper.toFavoritesPreviewResponse)),
        Effect.map(Option.getOrNull),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('GetOralFavoritesSession', ({ params, query }) =>
      unfinishedSession(params, favoritesStudySession, Option.fromNullishOr(query.categoryId)),
    )
    .handle('StartOralFavoritesSession', ({ params, payload }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          StartFavoritesSessionCommand.execute({
            ...key,
            categoryId: Option.fromNullishOr(payload.categoryId),
            questionCount: payload.questionCount,
          }),
        ),
        Effect.map(OralStudyResponseMapper.toSessionResponse),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          StudyCategoryNotFound: categoryNotFound,
          StaleSessionScope: staleSessionPreview,
          UnfinishedSessionExists: studySessionAlreadyStarted,
        }),
      ),
    )
    .handle('GetOralQuestionNotes', ({ params, query }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          GetQuestionNotesQuery.execute({
            ...key,
            categoryId: Option.fromNullishOr(query.categoryId),
            page: query,
          }),
        ),
        Effect.flatMap(
          withPageContentAssetAddresses(
            question => [question.body],
            OralStudyResponseMapper.toQuestionNoteResponse,
          ),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('ClearOralQuestionNote', ({ params }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          ClearQuestionNoteCommand.execute({ ...key, questionId: params.questionId }),
        ),
        Effect.map(noteResponse),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('SaveOralQuestionNote', ({ params, payload }) =>
      pathKey(params).pipe(
        Effect.flatMap(key =>
          SaveQuestionNoteCommand.execute({
            ...key,
            questionId: params.questionId,
            text: payload.text,
          }),
        ),
        Effect.map(noteResponse),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          QuestionNotOnPath: questionNotFound,
        }),
      ),
    )
    .handle('GetOralDailyPlan', ({ params }) =>
      pathKey(params).pipe(
        Effect.flatMap(OpenDailyPlanCommand.execute),
        Effect.map(SharedDailyPlanResponseMapper.toResponse),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('ChangeOralDailyPlanSettings', ({ params, payload }) =>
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
    .handle('GetOralSessionQuiz', ({ params }) =>
      sessionKey(params).pipe(
        Effect.flatMap(GetSessionQuizQuery.execute),
        Effect.map(
          Option.match({
            onNone: () => null,
            onSome: ({ quiz, availableFormats }) => ({
              quiz: Option.match(quiz, {
                onNone: () => null,
                onSome: OralStudyResponseMapper.toSessionQuizResponse,
              }),
              availableFormats,
            }),
          }),
        ),
        Effect.catchTags({ PathPermissionDenied: pathAccessDenied }),
      ),
    )
    .handle('GetOralQuizChecks', ({ params, query }) =>
      sessionKey(params).pipe(
        Effect.flatMap(key => GetQuizChecksQuery.execute({ ...key, page: query })),
        Effect.flatMap(
          withPageContentAssetAddresses(
            check => OralStudyResponseMapper.revealedQuizCheckContents([check]),
            OralStudyResponseMapper.toQuizCheckResponse,
          ),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('StartOralSessionQuiz', ({ params, payload }) =>
      sessionKey(params).pipe(
        Effect.flatMap(key =>
          StartSessionQuizCommand.execute({ ...key, formats: payload.formats }),
        ),
        Effect.map(OralStudyResponseMapper.toSessionQuizResponse),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          StudySessionNotFound: studySessionNotFound,
          QuizNotOffered: () => Effect.fail(new OralQuizUnavailable()),
          QuizFormatNotSupported: () => Effect.fail(new OralQuizFormatUnsupported()),
        }),
      ),
    )
    .handle('AnswerOralQuizCheck', ({ params, payload }) =>
      sessionKey(params).pipe(
        Effect.flatMap(key =>
          AnswerQuizCheckCommand.execute({
            ...key,
            position: params.position,
            optionIds: payload.optionIds,
          }),
        ),
        Effect.flatMap(({ awardedXp, rewards, check, quiz }) =>
          signedQuizCheck(check).pipe(
            Effect.map(signed => ({
              awardedXp,
              rewards: SharedResponseMapper.toResponse(rewards),
              check: signed,
              quiz: OralStudyResponseMapper.toSessionQuizResponse(quiz),
            })),
          ),
        ),
        Effect.catchTags({
          PathPermissionDenied: pathAccessDenied,
          QuizCheckNotFound: () => Effect.fail(new OralQuizCheckNotFound()),
          QuizCheckAlreadyAnswered: () => Effect.fail(new OralQuizCheckAlreadyAnswered()),
          QuizCheckWithdrawn: () => Effect.fail(new OralQuizCheckWithdrawn()),
          QuizSelectionNotAllowed: () => Effect.fail(new InvalidOralQuizSelection()),
        }),
      ),
    )
    .handle('GetOralQuestionDetails', ({ params }) =>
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

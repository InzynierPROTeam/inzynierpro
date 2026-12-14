import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import {
  DailyPlanSettingsConflict,
  InvalidDailyPlanSettings,
} from '~api-contracts/modules/daily-plan/errors.js'
import { ChangeDailyPlanSettingsPayload } from '~api-contracts/modules/daily-plan/requests.js'
import { DailyPlan } from '~api-contracts/modules/daily-plan/responses.js'
import {
  QuestionNotFound,
  SessionQuestionNotFound,
  SessionQuestionWithdrawn,
  StaleSessionPreview,
  StudySessionEnded,
  StudySessionNotFound,
} from '~api-contracts/modules/learning/errors.js'
import { SaveQuestionNotePayload } from '~api-contracts/modules/learning/requests.js'
import {
  DistrictChamberNotChosen,
  InvalidOralQuizSelection,
  InvalidOralSelfAssessment,
  OralQuizCheckAlreadyAnswered,
  OralQuizCheckNotFound,
  OralQuizCheckWithdrawn,
  OralQuizFormatUnsupported,
  OralQuizUnavailable,
  OralCategoryNotFound,
  OralSelfAssessmentAlreadySubmitted,
  OralSessionAlreadyStarted,
} from '~api-contracts/modules/oral-study/errors.js'
import {
  OralQuizCheckParams,
  AnswerOralQuizCheckPayload,
  StartOralSessionQuizPayload,
  OralFavoriteQuestionParams,
  OralPersonalQuestionsQuery,
  OralFavoritesScopeQuery,
  StartOralFavoritesSessionPayload,
  OralReviewPreviewQuery,
  OralReviewScopeQuery,
  StartOralReviewSessionPayload,
  LatestOralSessionQuery,
  OralCategoryParams,
  OralPathParams,
  OralSessionParams,
  OralSessionPreviewQuery,
  OralSessionQuestionParams,
  StartOralSessionPayload,
  SubmitOralSelfAssessmentPayload,
  OralQuestionDetailsParams,
} from '~api-contracts/modules/oral-study/requests.js'
import {
  AnswerOralQuizCheckResponse,
  OralQuizChecksResponse,
  OralSessionQuizStateResponse,
  StartOralSessionQuizResponse,
  OralQuestionNoteResult,
  OralFavoriteQuestion,
  OralCategoryQuestionsResponse,
  OralFavoriteQuestionsResponse,
  OralFavoritesPreviewResponse,
  OralQuestionNotesResponse,
  OralReviewPreviewResponse,
  EndOralSessionResponse,
  OralCategoryResponse,
  OralMaterialsResponse,
  OralSessionNextStepResponse,
  OralSessionPreviewResponse,
  OralSessionQuestionResponse,
  OralSessionResultsResponse,
  OralStudySessionResponse,
  OralStudySessionSummaryResponse,
  StartOralSessionResponse,
  SubmitOralSelfAssessmentResponse,
  OralQuestionDetailsResponse,
} from '~api-contracts/modules/oral-study/responses.js'
import { PathAccessDenied } from '~api-contracts/modules/preparation/errors.js'
import {
  InternalServerError,
  InvalidRequest,
  RateLimitExceeded,
} from '~api-contracts/utils/api-error.js'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

export const GetOralMaterialsEndpoint = HttpApiEndpoint.get(
  'GetOralMaterials',
  '/paths/:qualificationPathId/oral',
  {
    params: OralPathParams,
    query: CursorPagination,
    success: OralMaterialsResponse,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, PathAccessDenied],
  },
)

export const GetOralCategoryEndpoint = HttpApiEndpoint.get(
  'GetOralCategory',
  '/paths/:qualificationPathId/oral/categories/:categoryId',
  {
    params: OralCategoryParams,
    success: OralCategoryResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, OralCategoryNotFound],
  },
)

export const GetOralCategoryQuestionsEndpoint = HttpApiEndpoint.get(
  'GetOralCategoryQuestions',
  '/paths/:qualificationPathId/oral/categories/:categoryId/questions',
  {
    params: OralCategoryParams,
    query: CursorPagination,
    success: OralCategoryQuestionsResponse,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, PathAccessDenied],
  },
)

export const GetOralSessionPreviewEndpoint = HttpApiEndpoint.get(
  'GetOralSessionPreview',
  '/paths/:qualificationPathId/oral/preview',
  {
    params: OralPathParams,
    query: OralSessionPreviewQuery,
    success: OralSessionPreviewResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, DistrictChamberNotChosen],
  },
)

export const StartOralSessionEndpoint = HttpApiEndpoint.post(
  'StartOralSession',
  '/paths/:qualificationPathId/oral/sessions',
  {
    params: OralPathParams,
    payload: StartOralSessionPayload,
    success: StartOralSessionResponse,
    error: [
      InternalServerError,
      RateLimitExceeded,
      PathAccessDenied,
      OralCategoryNotFound,
      StaleSessionPreview,
      OralSessionAlreadyStarted,
      DistrictChamberNotChosen,
    ],
  },
)

export const GetLatestOralSessionEndpoint = HttpApiEndpoint.get(
  'GetLatestOralSession',
  '/paths/:qualificationPathId/oral/latest-session',
  {
    params: OralPathParams,
    query: LatestOralSessionQuery,
    success: OralStudySessionResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const GetOralSessionEndpoint = HttpApiEndpoint.get(
  'GetOralSession',
  '/paths/:qualificationPathId/oral/sessions/:sessionId',
  {
    params: OralSessionParams,
    success: OralStudySessionResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

// CONTRACT: Another account's session returns null.
export const GetOralSessionNextStepEndpoint = HttpApiEndpoint.get(
  'GetOralSessionNextStep',
  '/paths/:qualificationPathId/oral/sessions/:sessionId/next-step',
  {
    params: OralSessionParams,
    success: OralSessionNextStepResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const GetOralSessionSummaryEndpoint = HttpApiEndpoint.get(
  'GetOralSessionSummary',
  '/paths/:qualificationPathId/oral/sessions/:sessionId/summary',
  {
    params: OralSessionParams,
    success: OralStudySessionSummaryResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const GetOralSessionResultsEndpoint = HttpApiEndpoint.get(
  'GetOralSessionResults',
  '/paths/:qualificationPathId/oral/sessions/:sessionId/results',
  {
    params: OralSessionParams,
    query: CursorPagination,
    success: OralSessionResultsResponse,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, PathAccessDenied],
  },
)

// CONTRACT: Ending an already ended session is idempotent.
export const EndOralSessionEndpoint = HttpApiEndpoint.post(
  'EndOralSession',
  '/paths/:qualificationPathId/oral/sessions/:sessionId/end',
  {
    params: OralSessionParams,
    success: EndOralSessionResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, StudySessionNotFound],
  },
)

export const GetOralSessionQuestionEndpoint = HttpApiEndpoint.get(
  'GetOralSessionQuestion',
  '/paths/:qualificationPathId/oral/sessions/:sessionId/questions/:position',
  {
    params: OralSessionQuestionParams,
    success: OralSessionQuestionResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

// CONTRACT: Retrying the same self-assessment returns the stored result; a different assessment conflicts.
export const SubmitOralSelfAssessmentEndpoint = HttpApiEndpoint.post(
  'SubmitOralSelfAssessment',
  '/paths/:qualificationPathId/oral/sessions/:sessionId/questions/:position/self-assessment',
  {
    params: OralSessionQuestionParams,
    payload: SubmitOralSelfAssessmentPayload,
    success: SubmitOralSelfAssessmentResponse,
    error: [
      InternalServerError,
      RateLimitExceeded,
      PathAccessDenied,
      SessionQuestionNotFound,
      StudySessionEnded,
      SessionQuestionWithdrawn,
      QuestionNotFound,
      InvalidOralSelfAssessment,
      OralSelfAssessmentAlreadySubmitted,
    ],
  },
)

export const GetOralDailyPlanEndpoint = HttpApiEndpoint.get(
  'GetOralDailyPlan',
  '/paths/:qualificationPathId/oral/daily-plan',
  {
    params: OralPathParams,
    success: DailyPlan,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const ChangeOralDailyPlanSettingsEndpoint = HttpApiEndpoint.put(
  'ChangeOralDailyPlanSettings',
  '/paths/:qualificationPathId/oral/daily-plan/settings',
  {
    params: OralPathParams,
    payload: ChangeDailyPlanSettingsPayload,
    success: DailyPlan,
    error: [
      InternalServerError,
      RateLimitExceeded,
      PathAccessDenied,
      InvalidDailyPlanSettings,
      DailyPlanSettingsConflict,
    ],
  },
)

export const GetOralReviewPreviewEndpoint = HttpApiEndpoint.get(
  'GetOralReviewPreview',
  '/paths/:qualificationPathId/oral/review-preview',
  {
    params: OralPathParams,
    query: OralReviewPreviewQuery,
    success: OralReviewPreviewResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, DistrictChamberNotChosen],
  },
)

export const GetOralReviewSessionEndpoint = HttpApiEndpoint.get(
  'GetOralReviewSession',
  '/paths/:qualificationPathId/oral/review-session',
  {
    params: OralPathParams,
    query: OralReviewScopeQuery,
    success: OralStudySessionResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const StartOralReviewSessionEndpoint = HttpApiEndpoint.post(
  'StartOralReviewSession',
  '/paths/:qualificationPathId/oral/review-sessions',
  {
    params: OralPathParams,
    payload: StartOralReviewSessionPayload,
    success: StartOralSessionResponse,
    error: [
      InternalServerError,
      RateLimitExceeded,
      PathAccessDenied,
      OralCategoryNotFound,
      StaleSessionPreview,
      OralSessionAlreadyStarted,
      DistrictChamberNotChosen,
    ],
  },
)

export const GetOralFavoritesPreviewEndpoint = HttpApiEndpoint.get(
  'GetOralFavoritesPreview',
  '/paths/:qualificationPathId/oral/favorites-preview',
  {
    params: OralPathParams,
    query: OralFavoritesScopeQuery,
    success: OralFavoritesPreviewResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const GetOralFavoritesSessionEndpoint = HttpApiEndpoint.get(
  'GetOralFavoritesSession',
  '/paths/:qualificationPathId/oral/favorites-session',
  {
    params: OralPathParams,
    query: OralFavoritesScopeQuery,
    success: OralStudySessionResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const StartOralFavoritesSessionEndpoint = HttpApiEndpoint.post(
  'StartOralFavoritesSession',
  '/paths/:qualificationPathId/oral/favorites-sessions',
  {
    params: OralPathParams,
    payload: StartOralFavoritesSessionPayload,
    success: StartOralSessionResponse,
    error: [
      InternalServerError,
      RateLimitExceeded,
      PathAccessDenied,
      OralCategoryNotFound,
      StaleSessionPreview,
      OralSessionAlreadyStarted,
    ],
  },
)

export const MarkOralFavoriteQuestionEndpoint = HttpApiEndpoint.put(
  'MarkOralFavoriteQuestion',
  '/paths/:qualificationPathId/oral/favorites/:questionId',
  {
    params: OralFavoriteQuestionParams,
    success: OralFavoriteQuestion,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, QuestionNotFound],
  },
)

export const UnmarkOralFavoriteQuestionEndpoint = HttpApiEndpoint.delete(
  'UnmarkOralFavoriteQuestion',
  '/paths/:qualificationPathId/oral/favorites/:questionId',
  {
    params: OralFavoriteQuestionParams,
    success: OralFavoriteQuestion,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, QuestionNotFound],
  },
)

export const SaveOralQuestionNoteEndpoint = HttpApiEndpoint.put(
  'SaveOralQuestionNote',
  '/paths/:qualificationPathId/oral/notes/:questionId',
  {
    params: OralFavoriteQuestionParams,
    payload: SaveQuestionNotePayload,
    success: OralQuestionNoteResult,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, QuestionNotFound],
  },
)

export const ClearOralQuestionNoteEndpoint = HttpApiEndpoint.delete(
  'ClearOralQuestionNote',
  '/paths/:qualificationPathId/oral/notes/:questionId',
  {
    params: OralFavoriteQuestionParams,
    success: OralQuestionNoteResult,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, QuestionNotFound],
  },
)

export const GetOralFavoriteQuestionsEndpoint = HttpApiEndpoint.get(
  'GetOralFavoriteQuestions',
  '/paths/:qualificationPathId/oral/favorite-questions',
  {
    params: OralPathParams,
    query: OralPersonalQuestionsQuery,
    success: OralFavoriteQuestionsResponse,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, PathAccessDenied],
  },
)

export const GetOralQuestionNotesEndpoint = HttpApiEndpoint.get(
  'GetOralQuestionNotes',
  '/paths/:qualificationPathId/oral/question-notes',
  {
    params: OralPathParams,
    query: OralPersonalQuestionsQuery,
    success: OralQuestionNotesResponse,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, PathAccessDenied],
  },
)

export const GetOralQuestionDetailsEndpoint = HttpApiEndpoint.get(
  'GetOralQuestionDetails',
  '/paths/:qualificationPathId/oral/questions/:questionId',
  {
    params: OralQuestionDetailsParams,
    success: OralQuestionDetailsResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, QuestionNotFound],
  },
)

export const GetOralSessionQuizEndpoint = HttpApiEndpoint.get(
  'GetOralSessionQuiz',
  '/paths/:qualificationPathId/oral/sessions/:sessionId/quiz',
  {
    params: OralSessionParams,
    success: OralSessionQuizStateResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

// CONTRACT: Repeating a start returns the existing quiz when the requested formats support all its fixed checks.
export const StartOralSessionQuizEndpoint = HttpApiEndpoint.post(
  'StartOralSessionQuiz',
  '/paths/:qualificationPathId/oral/sessions/:sessionId/quiz',
  {
    params: OralSessionParams,
    payload: StartOralSessionQuizPayload,
    success: StartOralSessionQuizResponse,
    error: [
      InternalServerError,
      RateLimitExceeded,
      PathAccessDenied,
      StudySessionNotFound,
      OralQuizUnavailable,
      OralQuizFormatUnsupported,
    ],
  },
)

// CONTRACT: A session without a quiz, or another learner's session, returns an empty page.
export const GetOralQuizChecksEndpoint = HttpApiEndpoint.get(
  'GetOralQuizChecks',
  '/paths/:qualificationPathId/oral/sessions/:sessionId/quiz/checks',
  {
    params: OralSessionParams,
    query: CursorPagination,
    success: OralQuizChecksResponse,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, PathAccessDenied],
  },
)

// CONTRACT: Retrying the same answer returns the stored result; a different answer conflicts.
export const AnswerOralQuizCheckEndpoint = HttpApiEndpoint.post(
  'AnswerOralQuizCheck',
  '/paths/:qualificationPathId/oral/sessions/:sessionId/quiz/checks/:position/answer',
  {
    params: OralQuizCheckParams,
    payload: AnswerOralQuizCheckPayload,
    success: AnswerOralQuizCheckResponse,
    error: [
      InternalServerError,
      RateLimitExceeded,
      PathAccessDenied,
      OralQuizCheckNotFound,
      OralQuizCheckAlreadyAnswered,
      OralQuizCheckWithdrawn,
      InvalidOralQuizSelection,
    ],
  },
)

export const OralStudyApi = HttpApiGroup.make('OralStudy')
  .add(ClearOralQuestionNoteEndpoint)
  .add(SaveOralQuestionNoteEndpoint)
  .add(UnmarkOralFavoriteQuestionEndpoint)
  .add(MarkOralFavoriteQuestionEndpoint)
  .add(GetOralQuestionDetailsEndpoint)
  .add(GetOralFavoritesPreviewEndpoint)
  .add(GetOralFavoritesSessionEndpoint)
  .add(StartOralFavoritesSessionEndpoint)
  .add(GetOralFavoriteQuestionsEndpoint)
  .add(GetOralQuestionNotesEndpoint)
  .add(GetOralDailyPlanEndpoint)
  .add(ChangeOralDailyPlanSettingsEndpoint)
  .add(GetOralReviewPreviewEndpoint)
  .add(GetOralReviewSessionEndpoint)
  .add(StartOralReviewSessionEndpoint)
  .add(GetOralMaterialsEndpoint)
  .add(GetOralCategoryEndpoint)
  .add(GetOralCategoryQuestionsEndpoint)
  .add(GetOralSessionPreviewEndpoint)
  .add(StartOralSessionEndpoint)
  .add(GetLatestOralSessionEndpoint)
  .add(GetOralSessionEndpoint)
  .add(GetOralSessionNextStepEndpoint)
  .add(GetOralSessionSummaryEndpoint)
  .add(GetOralSessionResultsEndpoint)
  .add(EndOralSessionEndpoint)
  .add(GetOralSessionQuestionEndpoint)
  .add(SubmitOralSelfAssessmentEndpoint)
  .add(GetOralSessionQuizEndpoint)
  .add(StartOralSessionQuizEndpoint)
  .add(GetOralQuizChecksEndpoint)
  .add(AnswerOralQuizCheckEndpoint)
  .middleware(Authentication)
  .prefix('/study')

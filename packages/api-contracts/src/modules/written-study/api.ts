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
import { PathAccessDenied } from '~api-contracts/modules/preparation/errors.js'
import {
  DocumentNotFound,
  InvalidSessionAnswer,
  SessionAnswerAlreadySubmitted,
  StudySessionAlreadyStarted,
} from '~api-contracts/modules/written-study/errors.js'
import {
  DocumentQuestionsQuery,
  DocumentsQuery,
  FavoriteQuestionParams,
  FavoritesScopeQuery,
  GetDocumentsParams,
  GetDocumentParams,
  LatestSessionQuery,
  PersonalQuestionsQuery,
  QuestionNoteParams,
  RecordSessionAssistancePayload,
  SessionPreviewQuery,
  ReviewScopeQuery,
  SessionParams,
  SessionQuestionParams,
  SessionResultsQuery,
  StartFavoritesSessionPayload,
  StartReviewSessionPayload,
  StartSessionPayload,
  SubmitSessionAnswerPayload,
  QuestionDetailsParams,
} from '~api-contracts/modules/written-study/requests.js'
import {
  DocumentQuestionsResponse,
  DocumentResponse,
  DocumentsResponse,
  EndSessionResponse,
  FavoriteQuestionResponse,
  FavoriteQuestionsResponse,
  FavoritesPreviewResponse,
  LatestStudySessionResponse,
  QuestionNoteResponse,
  QuestionNotesResponse,
  ReviewPreviewResponse,
  SessionNextStepResponse,
  SessionPreviewResponse,
  SessionQuestionResponse,
  SessionResultsResponse,
  StartFavoritesSessionResponse,
  StartReviewSessionResponse,
  StartSessionResponse,
  StudySessionSummaryResponse,
  StudySessionResponse,
  RecordSessionAssistanceResponse,
  SubmitSessionAnswerResponse,
  QuestionDetailsResponse,
} from '~api-contracts/modules/written-study/responses.js'
import {
  InternalServerError,
  InvalidRequest,
  RateLimitExceeded,
} from '~api-contracts/utils/api-error.js'

export const GetDocumentsEndpoint = HttpApiEndpoint.get(
  'GetDocuments',
  '/paths/:qualificationPathId/documents',
  {
    params: GetDocumentsParams,
    query: DocumentsQuery,
    success: DocumentsResponse,
    error: [
      InternalServerError,
      RateLimitExceeded,
      InvalidRequest,
      PathAccessDenied,
      DocumentNotFound,
    ],
  },
)

export const GetDocumentEndpoint = HttpApiEndpoint.get(
  'GetDocument',
  '/paths/:qualificationPathId/documents/:documentId',
  {
    params: GetDocumentParams,
    success: DocumentResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, DocumentNotFound],
  },
)

export const GetDocumentQuestionsEndpoint = HttpApiEndpoint.get(
  'GetDocumentQuestions',
  '/paths/:qualificationPathId/documents/:documentId/questions',
  {
    params: GetDocumentParams,
    query: DocumentQuestionsQuery,
    success: DocumentQuestionsResponse,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, PathAccessDenied],
  },
)

export const GetSessionPreviewEndpoint = HttpApiEndpoint.get(
  'GetSessionPreview',
  '/paths/:qualificationPathId/preview',
  {
    params: GetDocumentsParams,
    query: SessionPreviewQuery,
    success: SessionPreviewResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const StartSessionEndpoint = HttpApiEndpoint.post(
  'StartSession',
  '/paths/:qualificationPathId/sessions',
  {
    params: GetDocumentsParams,
    payload: StartSessionPayload,
    success: StartSessionResponse,
    error: [
      InternalServerError,
      RateLimitExceeded,
      PathAccessDenied,
      DocumentNotFound,
      StaleSessionPreview,
      StudySessionAlreadyStarted,
    ],
  },
)

export const GetDailyPlanEndpoint = HttpApiEndpoint.get(
  'GetDailyPlan',
  '/paths/:qualificationPathId/daily-plan',
  {
    params: GetDocumentsParams,
    success: DailyPlan,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const ChangeDailyPlanSettingsEndpoint = HttpApiEndpoint.put(
  'ChangeDailyPlanSettings',
  '/paths/:qualificationPathId/daily-plan/settings',
  {
    params: GetDocumentsParams,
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

export const GetReviewPreviewEndpoint = HttpApiEndpoint.get(
  'GetReviewPreview',
  '/paths/:qualificationPathId/review-preview',
  {
    params: GetDocumentsParams,
    query: ReviewScopeQuery,
    success: ReviewPreviewResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const GetReviewSessionEndpoint = HttpApiEndpoint.get(
  'GetReviewSession',
  '/paths/:qualificationPathId/review-session',
  {
    params: GetDocumentsParams,
    query: ReviewScopeQuery,
    success: StudySessionResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const StartReviewSessionEndpoint = HttpApiEndpoint.post(
  'StartReviewSession',
  '/paths/:qualificationPathId/review-sessions',
  {
    params: GetDocumentsParams,
    payload: StartReviewSessionPayload,
    success: StartReviewSessionResponse,
    error: [
      InternalServerError,
      RateLimitExceeded,
      PathAccessDenied,
      DocumentNotFound,
      StaleSessionPreview,
      StudySessionAlreadyStarted,
    ],
  },
)

export const MarkFavoriteQuestionEndpoint = HttpApiEndpoint.put(
  'MarkFavoriteQuestion',
  '/paths/:qualificationPathId/favorites/:questionId',
  {
    params: FavoriteQuestionParams,
    success: FavoriteQuestionResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, QuestionNotFound],
  },
)

export const UnmarkFavoriteQuestionEndpoint = HttpApiEndpoint.delete(
  'UnmarkFavoriteQuestion',
  '/paths/:qualificationPathId/favorites/:questionId',
  {
    params: FavoriteQuestionParams,
    success: FavoriteQuestionResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const SaveQuestionNoteEndpoint = HttpApiEndpoint.put(
  'SaveQuestionNote',
  '/paths/:qualificationPathId/notes/:questionId',
  {
    params: QuestionNoteParams,
    payload: SaveQuestionNotePayload,
    success: QuestionNoteResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, QuestionNotFound],
  },
)

export const ClearQuestionNoteEndpoint = HttpApiEndpoint.delete(
  'ClearQuestionNote',
  '/paths/:qualificationPathId/notes/:questionId',
  {
    params: QuestionNoteParams,
    success: QuestionNoteResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const GetFavoriteQuestionsEndpoint = HttpApiEndpoint.get(
  'GetFavoriteQuestions',
  '/paths/:qualificationPathId/favorite-questions',
  {
    params: GetDocumentsParams,
    query: PersonalQuestionsQuery,
    success: FavoriteQuestionsResponse,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, PathAccessDenied],
  },
)

export const GetQuestionNotesEndpoint = HttpApiEndpoint.get(
  'GetQuestionNotes',
  '/paths/:qualificationPathId/question-notes',
  {
    params: GetDocumentsParams,
    query: PersonalQuestionsQuery,
    success: QuestionNotesResponse,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, PathAccessDenied],
  },
)

export const GetQuestionDetailsEndpoint = HttpApiEndpoint.get(
  'GetQuestionDetails',
  '/paths/:qualificationPathId/questions/:questionId',
  {
    params: QuestionDetailsParams,
    success: QuestionDetailsResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, QuestionNotFound],
  },
)

export const GetFavoritesPreviewEndpoint = HttpApiEndpoint.get(
  'GetFavoritesPreview',
  '/paths/:qualificationPathId/favorites-preview',
  {
    params: GetDocumentsParams,
    query: FavoritesScopeQuery,
    success: FavoritesPreviewResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const GetFavoritesSessionEndpoint = HttpApiEndpoint.get(
  'GetFavoritesSession',
  '/paths/:qualificationPathId/favorites-session',
  {
    params: GetDocumentsParams,
    query: FavoritesScopeQuery,
    success: StudySessionResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const StartFavoritesSessionEndpoint = HttpApiEndpoint.post(
  'StartFavoritesSession',
  '/paths/:qualificationPathId/favorites-sessions',
  {
    params: GetDocumentsParams,
    payload: StartFavoritesSessionPayload,
    success: StartFavoritesSessionResponse,
    error: [
      InternalServerError,
      RateLimitExceeded,
      PathAccessDenied,
      DocumentNotFound,
      StaleSessionPreview,
      StudySessionAlreadyStarted,
    ],
  },
)

export const GetLatestSessionEndpoint = HttpApiEndpoint.get(
  'GetLatestSession',
  '/paths/:qualificationPathId/latest-session',
  {
    params: GetDocumentsParams,
    query: LatestSessionQuery,
    success: LatestStudySessionResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const GetSessionEndpoint = HttpApiEndpoint.get(
  'GetSession',
  '/paths/:qualificationPathId/sessions/:sessionId',
  {
    params: SessionParams,
    success: StudySessionResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

// CONTRACT: Another account's session returns null.
export const GetSessionNextStepEndpoint = HttpApiEndpoint.get(
  'GetSessionNextStep',
  '/paths/:qualificationPathId/sessions/:sessionId/next-step',
  {
    params: SessionParams,
    success: SessionNextStepResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

// CONTRACT: An unfinished session has a null summary.
export const GetSessionSummaryEndpoint = HttpApiEndpoint.get(
  'GetSessionSummary',
  '/paths/:qualificationPathId/sessions/:sessionId/summary',
  {
    params: SessionParams,
    success: StudySessionSummaryResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const GetSessionResultsEndpoint = HttpApiEndpoint.get(
  'GetSessionResults',
  '/paths/:qualificationPathId/sessions/:sessionId/results',
  {
    params: SessionParams,
    query: SessionResultsQuery,
    success: SessionResultsResponse,
    error: [InternalServerError, RateLimitExceeded, InvalidRequest, PathAccessDenied],
  },
)

// CONTRACT: Ending an already ended session is idempotent.
export const EndSessionEndpoint = HttpApiEndpoint.post(
  'EndSession',
  '/paths/:qualificationPathId/sessions/:sessionId/end',
  {
    params: SessionParams,
    success: EndSessionResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, StudySessionNotFound],
  },
)

export const GetSessionQuestionEndpoint = HttpApiEndpoint.get(
  'GetSessionQuestion',
  '/paths/:qualificationPathId/sessions/:sessionId/questions/:position',
  {
    params: SessionQuestionParams,
    success: SessionQuestionResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied],
  },
)

export const RecordSessionAssistanceEndpoint = HttpApiEndpoint.post(
  'RecordSessionAssistance',
  '/paths/:qualificationPathId/sessions/:sessionId/questions/:position/assistance',
  {
    params: SessionQuestionParams,
    payload: RecordSessionAssistancePayload,
    success: RecordSessionAssistanceResponse,
    error: [InternalServerError, RateLimitExceeded, PathAccessDenied, SessionQuestionNotFound],
  },
)

// CONTRACT: Retrying the same answer returns the stored result; a different answer conflicts.
export const SubmitSessionAnswerEndpoint = HttpApiEndpoint.post(
  'SubmitSessionAnswer',
  '/paths/:qualificationPathId/sessions/:sessionId/questions/:position/answer',
  {
    params: SessionQuestionParams,
    payload: SubmitSessionAnswerPayload,
    success: SubmitSessionAnswerResponse,
    error: [
      InternalServerError,
      RateLimitExceeded,
      PathAccessDenied,
      SessionQuestionNotFound,
      StudySessionEnded,
      SessionQuestionWithdrawn,
      InvalidSessionAnswer,
      SessionAnswerAlreadySubmitted,
    ],
  },
)

export const StudyApi = HttpApiGroup.make('Study')
  .add(GetDocumentsEndpoint)
  .add(GetDocumentEndpoint)
  .add(GetDocumentQuestionsEndpoint)
  .add(GetSessionPreviewEndpoint)
  .add(StartSessionEndpoint)
  .add(GetDailyPlanEndpoint)
  .add(ChangeDailyPlanSettingsEndpoint)
  .add(GetReviewPreviewEndpoint)
  .add(GetReviewSessionEndpoint)
  .add(StartReviewSessionEndpoint)
  .add(MarkFavoriteQuestionEndpoint)
  .add(UnmarkFavoriteQuestionEndpoint)
  .add(SaveQuestionNoteEndpoint)
  .add(ClearQuestionNoteEndpoint)
  .add(GetFavoriteQuestionsEndpoint)
  .add(GetQuestionNotesEndpoint)
  .add(GetQuestionDetailsEndpoint)
  .add(GetFavoritesPreviewEndpoint)
  .add(GetFavoritesSessionEndpoint)
  .add(StartFavoritesSessionEndpoint)
  .add(GetLatestSessionEndpoint)
  .add(GetSessionEndpoint)
  .add(GetSessionSummaryEndpoint)
  .add(GetSessionNextStepEndpoint)
  .add(GetSessionResultsEndpoint)
  .add(EndSessionEndpoint)
  .add(GetSessionQuestionEndpoint)
  .add(RecordSessionAssistanceEndpoint)
  .add(SubmitSessionAnswerEndpoint)
  .middleware(Authentication)
  .prefix('/study')

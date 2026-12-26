import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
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
import { InvalidRequest } from '~api-contracts/utils/api-error.js'
import { CursorPagination } from '~api-contracts/utils/pagination.js'

export const GetDocumentsEndpoint = HttpApiEndpoint.get(
  'GetDocuments',
  '/paths/:qualificationPathId/documents',
  {
    params: GetDocumentsParams,
    query: CursorPagination,
    success: DocumentsResponse,
    error: [InvalidRequest, PathAccessDenied, DocumentNotFound],
  },
).middleware(AccountReadLimit)

export const GetDocumentEndpoint = HttpApiEndpoint.get(
  'GetDocument',
  '/paths/:qualificationPathId/documents/:documentId',
  {
    params: GetDocumentParams,
    success: DocumentResponse,
    error: [PathAccessDenied, DocumentNotFound],
  },
).middleware(AccountReadLimit)

export const GetDocumentQuestionsEndpoint = HttpApiEndpoint.get(
  'GetDocumentQuestions',
  '/paths/:qualificationPathId/documents/:documentId/questions',
  {
    params: GetDocumentParams,
    query: CursorPagination,
    success: DocumentQuestionsResponse,
    error: [InvalidRequest, PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const GetSessionPreviewEndpoint = HttpApiEndpoint.get(
  'GetSessionPreview',
  '/paths/:qualificationPathId/preview',
  {
    params: GetDocumentsParams,
    query: SessionPreviewQuery,
    success: SessionPreviewResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const StartSessionEndpoint = HttpApiEndpoint.post(
  'StartSession',
  '/paths/:qualificationPathId/sessions',
  {
    params: GetDocumentsParams,
    payload: StartSessionPayload,
    success: StartSessionResponse,
    error: [PathAccessDenied, DocumentNotFound, StaleSessionPreview, StudySessionAlreadyStarted],
  },
).middleware(AccountWriteLimit)

export const GetDailyPlanEndpoint = HttpApiEndpoint.get(
  'GetDailyPlan',
  '/paths/:qualificationPathId/daily-plan',
  {
    params: GetDocumentsParams,
    success: DailyPlan,
    error: [PathAccessDenied],
  },
).middleware(AccountWriteLimit)

export const ChangeDailyPlanSettingsEndpoint = HttpApiEndpoint.put(
  'ChangeDailyPlanSettings',
  '/paths/:qualificationPathId/daily-plan/settings',
  {
    params: GetDocumentsParams,
    payload: ChangeDailyPlanSettingsPayload,
    success: DailyPlan,
    error: [PathAccessDenied, InvalidDailyPlanSettings, DailyPlanSettingsConflict],
  },
).middleware(AccountWriteLimit)

export const GetReviewPreviewEndpoint = HttpApiEndpoint.get(
  'GetReviewPreview',
  '/paths/:qualificationPathId/review-preview',
  {
    params: GetDocumentsParams,
    query: ReviewScopeQuery,
    success: ReviewPreviewResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const GetReviewSessionEndpoint = HttpApiEndpoint.get(
  'GetReviewSession',
  '/paths/:qualificationPathId/review-session',
  {
    params: GetDocumentsParams,
    query: ReviewScopeQuery,
    success: StudySessionResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const StartReviewSessionEndpoint = HttpApiEndpoint.post(
  'StartReviewSession',
  '/paths/:qualificationPathId/review-sessions',
  {
    params: GetDocumentsParams,
    payload: StartReviewSessionPayload,
    success: StartReviewSessionResponse,
    error: [PathAccessDenied, DocumentNotFound, StaleSessionPreview, StudySessionAlreadyStarted],
  },
).middleware(AccountWriteLimit)

export const MarkFavoriteQuestionEndpoint = HttpApiEndpoint.put(
  'MarkFavoriteQuestion',
  '/paths/:qualificationPathId/favorites/:questionId',
  {
    params: FavoriteQuestionParams,
    success: FavoriteQuestionResponse,
    error: [PathAccessDenied, QuestionNotFound],
  },
).middleware(AccountWriteLimit)

export const UnmarkFavoriteQuestionEndpoint = HttpApiEndpoint.delete(
  'UnmarkFavoriteQuestion',
  '/paths/:qualificationPathId/favorites/:questionId',
  {
    params: FavoriteQuestionParams,
    success: FavoriteQuestionResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountWriteLimit)

export const SaveQuestionNoteEndpoint = HttpApiEndpoint.put(
  'SaveQuestionNote',
  '/paths/:qualificationPathId/notes/:questionId',
  {
    params: QuestionNoteParams,
    payload: SaveQuestionNotePayload,
    success: QuestionNoteResponse,
    error: [PathAccessDenied, QuestionNotFound],
  },
).middleware(AccountWriteLimit)

export const ClearQuestionNoteEndpoint = HttpApiEndpoint.delete(
  'ClearQuestionNote',
  '/paths/:qualificationPathId/notes/:questionId',
  {
    params: QuestionNoteParams,
    success: QuestionNoteResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountWriteLimit)

export const GetFavoriteQuestionsEndpoint = HttpApiEndpoint.get(
  'GetFavoriteQuestions',
  '/paths/:qualificationPathId/favorite-questions',
  {
    params: GetDocumentsParams,
    query: PersonalQuestionsQuery,
    success: FavoriteQuestionsResponse,
    error: [InvalidRequest, PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const GetQuestionNotesEndpoint = HttpApiEndpoint.get(
  'GetQuestionNotes',
  '/paths/:qualificationPathId/question-notes',
  {
    params: GetDocumentsParams,
    query: PersonalQuestionsQuery,
    success: QuestionNotesResponse,
    error: [InvalidRequest, PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const GetQuestionDetailsEndpoint = HttpApiEndpoint.get(
  'GetQuestionDetails',
  '/paths/:qualificationPathId/questions/:questionId',
  {
    params: QuestionDetailsParams,
    success: QuestionDetailsResponse,
    error: [PathAccessDenied, QuestionNotFound],
  },
).middleware(AccountReadLimit)

export const GetFavoritesPreviewEndpoint = HttpApiEndpoint.get(
  'GetFavoritesPreview',
  '/paths/:qualificationPathId/favorites-preview',
  {
    params: GetDocumentsParams,
    query: FavoritesScopeQuery,
    success: FavoritesPreviewResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const GetFavoritesSessionEndpoint = HttpApiEndpoint.get(
  'GetFavoritesSession',
  '/paths/:qualificationPathId/favorites-session',
  {
    params: GetDocumentsParams,
    query: FavoritesScopeQuery,
    success: StudySessionResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const StartFavoritesSessionEndpoint = HttpApiEndpoint.post(
  'StartFavoritesSession',
  '/paths/:qualificationPathId/favorites-sessions',
  {
    params: GetDocumentsParams,
    payload: StartFavoritesSessionPayload,
    success: StartFavoritesSessionResponse,
    error: [PathAccessDenied, DocumentNotFound, StaleSessionPreview, StudySessionAlreadyStarted],
  },
).middleware(AccountWriteLimit)

export const GetLatestSessionEndpoint = HttpApiEndpoint.get(
  'GetLatestSession',
  '/paths/:qualificationPathId/latest-session',
  {
    params: GetDocumentsParams,
    query: LatestSessionQuery,
    success: LatestStudySessionResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const GetSessionEndpoint = HttpApiEndpoint.get(
  'GetSession',
  '/paths/:qualificationPathId/sessions/:sessionId',
  {
    params: SessionParams,
    success: StudySessionResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountReadLimit)

// CONTRACT: Another account's session returns null.
export const GetSessionNextStepEndpoint = HttpApiEndpoint.get(
  'GetSessionNextStep',
  '/paths/:qualificationPathId/sessions/:sessionId/next-step',
  {
    params: SessionParams,
    success: SessionNextStepResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountReadLimit)

// CONTRACT: An unfinished session has a null summary.
export const GetSessionSummaryEndpoint = HttpApiEndpoint.get(
  'GetSessionSummary',
  '/paths/:qualificationPathId/sessions/:sessionId/summary',
  {
    params: SessionParams,
    success: StudySessionSummaryResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const GetSessionResultsEndpoint = HttpApiEndpoint.get(
  'GetSessionResults',
  '/paths/:qualificationPathId/sessions/:sessionId/results',
  {
    params: SessionParams,
    query: CursorPagination,
    success: SessionResultsResponse,
    error: [InvalidRequest, PathAccessDenied],
  },
).middleware(AccountReadLimit)

// CONTRACT: Ending an already ended session is idempotent.
export const EndSessionEndpoint = HttpApiEndpoint.post(
  'EndSession',
  '/paths/:qualificationPathId/sessions/:sessionId/end',
  {
    params: SessionParams,
    success: EndSessionResponse,
    error: [PathAccessDenied, StudySessionNotFound],
  },
).middleware(AccountWriteLimit)

export const GetSessionQuestionEndpoint = HttpApiEndpoint.get(
  'GetSessionQuestion',
  '/paths/:qualificationPathId/sessions/:sessionId/questions/:position',
  {
    params: SessionQuestionParams,
    success: SessionQuestionResponse,
    error: [PathAccessDenied],
  },
).middleware(AccountReadLimit)

export const RecordSessionAssistanceEndpoint = HttpApiEndpoint.post(
  'RecordSessionAssistance',
  '/paths/:qualificationPathId/sessions/:sessionId/questions/:position/assistance',
  {
    params: SessionQuestionParams,
    payload: RecordSessionAssistancePayload,
    success: RecordSessionAssistanceResponse,
    error: [PathAccessDenied, SessionQuestionNotFound],
  },
).middleware(AccountWriteLimit)

// CONTRACT: Retrying the same answer returns the stored result; a different answer conflicts.
export const SubmitSessionAnswerEndpoint = HttpApiEndpoint.post(
  'SubmitSessionAnswer',
  '/paths/:qualificationPathId/sessions/:sessionId/questions/:position/answer',
  {
    params: SessionQuestionParams,
    payload: SubmitSessionAnswerPayload,
    success: SubmitSessionAnswerResponse,
    error: [
      PathAccessDenied,
      SessionQuestionNotFound,
      StudySessionEnded,
      SessionQuestionWithdrawn,
      InvalidSessionAnswer,
      SessionAnswerAlreadySubmitted,
    ],
  },
).middleware(AccountWriteLimit)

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

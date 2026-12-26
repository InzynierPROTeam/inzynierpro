import { StaleSessionPreview } from '@inzpro/api-contracts/modules/learning/errors'
import { Effect, Option } from 'effect'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import type { GroupHandlers } from '~backend/runtime/http/GroupHandlers.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'

import * as ClearQuestionNoteCommand from '../application/personal/ClearQuestionNoteCommand.js'
import * as GetFavoriteQuestionsQuery from '../application/personal/GetFavoriteQuestionsQuery.js'
import * as GetFavoritesPreviewQuery from '../application/personal/GetFavoritesPreviewQuery.js'
import * as GetQuestionNotesQuery from '../application/personal/GetQuestionNotesQuery.js'
import * as MarkFavoriteCommand from '../application/personal/MarkFavoriteCommand.js'
import * as SaveQuestionNoteCommand from '../application/personal/SaveQuestionNoteCommand.js'
import * as StartFavoritesSessionCommand from '../application/personal/StartFavoritesSessionCommand.js'
import * as UnmarkFavoriteCommand from '../application/personal/UnmarkFavoriteCommand.js'
import {
  pathAccessDenied,
  documentNotFound,
  questionNotFound,
  studySessionAlreadyStarted,
} from './StudyHandlerErrors.js'
import * as StudyRequestMapper from './StudyRequestMapper.js'
import * as WrittenStudyResponseMapper from './WrittenStudyResponseMapper.js'

export const handlers = {
  MarkFavoriteQuestion: ({ params }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key => MarkFavoriteCommand.execute({ ...key, questionId: params.questionId })),
      Effect.as({ questionId: params.questionId, isFavorite: true }),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        QuestionNotOnPath: () => questionNotFound,
      }),
    ),
  UnmarkFavoriteQuestion: ({ params }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        UnmarkFavoriteCommand.execute({ ...key, questionId: params.questionId }),
      ),
      Effect.as({ questionId: params.questionId, isFavorite: false }),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  GetFavoriteQuestions: ({ params, query }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        GetFavoriteQuestionsQuery.execute({
          ...key,
          documentId: Option.fromNullishOr(query.documentId),
          page: query,
        }),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  GetFavoritesPreview: ({ params, query }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        GetFavoritesPreviewQuery.execute({
          ...key,
          documentId: Option.fromNullishOr(query.documentId),
        }),
      ),
      Effect.map(found =>
        Option.getOrNull(Option.map(found, WrittenStudyResponseMapper.toFavoritesPreviewResponse)),
      ),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  StartFavoritesSession: ({ params, payload }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        StartFavoritesSessionCommand.execute({
          ...key,
          documentId: Option.fromNullishOr(payload.documentId),
          questionCount: payload.questionCount,
        }).pipe(Effect.map(WrittenStudyResponseMapper.toSessionResponse)),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        StudyDocumentNotFound: () => documentNotFound,
        StaleSessionScope: () => Effect.fail(new StaleSessionPreview()),
        UnfinishedSessionExists: studySessionAlreadyStarted,
      }),
    ),
  GetQuestionNotes: ({ params, query }) =>
    StudyRequestMapper.pathKey(params).pipe(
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
        PathPermissionDenied: () => pathAccessDenied,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  SaveQuestionNote: ({ params, payload }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        SaveQuestionNoteCommand.execute({
          ...key,
          questionId: params.questionId,
          text: payload.text,
        }),
      ),
      Effect.map(WrittenStudyResponseMapper.toQuestionNoteResultResponse),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        QuestionNotOnPath: () => questionNotFound,
      }),
    ),
  ClearQuestionNote: ({ params }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        ClearQuestionNoteCommand.execute({ ...key, questionId: params.questionId }),
      ),
      Effect.map(WrittenStudyResponseMapper.toQuestionNoteResultResponse),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
} satisfies Partial<GroupHandlers<'Study'>>

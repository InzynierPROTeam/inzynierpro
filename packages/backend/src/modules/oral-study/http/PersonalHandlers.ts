import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Effect, Option } from 'effect'
import * as SharedQuestionNoteResponseMapper from '~backend/modules/learning/http/SharedQuestionNoteResponseMapper.js'
import type { QuestionNote } from '~backend/modules/learning/public.js'
import type { GroupHandlers } from '~backend/runtime/http/GroupHandlers.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { withPageContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as ClearQuestionNoteCommand from '../application/personal/ClearQuestionNoteCommand.js'
import * as GetFavoriteQuestionsQuery from '../application/personal/GetFavoriteQuestionsQuery.js'
import * as GetFavoritesPreviewQuery from '../application/personal/GetFavoritesPreviewQuery.js'
import * as GetQuestionNotesQuery from '../application/personal/GetQuestionNotesQuery.js'
import * as MarkFavoriteCommand from '../application/personal/MarkFavoriteCommand.js'
import * as SaveQuestionNoteCommand from '../application/personal/SaveQuestionNoteCommand.js'
import * as StartFavoritesSessionCommand from '../application/personal/StartFavoritesSessionCommand.js'
import * as UnmarkFavoriteCommand from '../application/personal/UnmarkFavoriteCommand.js'
import * as OralStudyResponseMapper from './OralStudyResponseMapper.js'
import {
  pathAccessDenied,
  categoryNotFound,
  staleSessionPreview,
  questionNotFound,
  studySessionAlreadyStarted,
} from './StudyHandlerErrors.js'
import * as StudyRequestMapper from './StudyRequestMapper.js'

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

export const handlers = {
  GetOralFavoriteQuestions: ({ params, query }) =>
    StudyRequestMapper.pathKey(params).pipe(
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
        PathPermissionDenied: () => pathAccessDenied,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  UnmarkOralFavoriteQuestion: ({ params }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        UnmarkFavoriteCommand.execute({ ...key, questionId: params.questionId }),
      ),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  MarkOralFavoriteQuestion: ({ params }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key => MarkFavoriteCommand.execute({ ...key, questionId: params.questionId })),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        QuestionNotOnPath: () => questionNotFound,
      }),
    ),
  GetOralFavoritesPreview: ({ params, query }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        GetFavoritesPreviewQuery.execute({
          ...key,
          categoryId: Option.fromNullishOr(query.categoryId),
        }),
      ),
      Effect.map(Option.map(OralStudyResponseMapper.toFavoritesPreviewResponse)),
      Effect.map(Option.getOrNull),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  StartOralFavoritesSession: ({ params, payload }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        StartFavoritesSessionCommand.execute({
          ...key,
          categoryId: Option.fromNullishOr(payload.categoryId),
          questionCount: payload.questionCount,
        }),
      ),
      Effect.map(OralStudyResponseMapper.toSessionResponse),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        StudyCategoryNotFound: () => categoryNotFound,
        StaleSessionScope: () => staleSessionPreview,
        UnfinishedSessionExists: studySessionAlreadyStarted,
      }),
    ),
  GetOralQuestionNotes: ({ params, query }) =>
    StudyRequestMapper.pathKey(params).pipe(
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
        PathPermissionDenied: () => pathAccessDenied,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  ClearOralQuestionNote: ({ params }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        ClearQuestionNoteCommand.execute({ ...key, questionId: params.questionId }),
      ),
      Effect.map(noteResponse),
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
    ),
  SaveOralQuestionNote: ({ params, payload }) =>
    StudyRequestMapper.pathKey(params).pipe(
      Effect.flatMap(key =>
        SaveQuestionNoteCommand.execute({
          ...key,
          questionId: params.questionId,
          text: payload.text,
        }),
      ),
      Effect.map(noteResponse),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
        QuestionNotOnPath: () => questionNotFound,
      }),
    ),
} satisfies Partial<GroupHandlers<'OralStudy'>>

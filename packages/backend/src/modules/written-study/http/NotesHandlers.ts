import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import {
  failQuestionNoteWrite,
  failStudyRead,
  failStudyWrite,
  questionNotFound,
} from '~backend/modules/learning/http/Errors.js'
import { pathAccessDenied, failPreparationRead } from '~backend/modules/preparation/http/Errors.js'
import { clearQuestionNote } from '~backend/modules/written-study/application/ClearQuestionNoteCommand.js'
import { getQuestionNotes } from '~backend/modules/written-study/application/QuestionNotesQuery.js'
import { saveQuestionNote } from '~backend/modules/written-study/application/SaveQuestionNoteCommand.js'
import {
  toQuestionNoteItemDto,
  toQuestionNoteResultDto,
} from '~backend/modules/written-study/http/Mappers.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
} from '~backend/runtime/http/RateLimit.js'

export const notesHandlers = {
  GetQuestionNotes: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getQuestionNotes(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(query.documentId),
            query,
          ),
        ),
      ),
      Effect.map(page => mapCursorPage(page, toQuestionNoteItemDto)),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  SaveQuestionNote: ({ params, payload }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          saveQuestionNote(user.id, params.qualificationPathId, params.questionId, payload.text),
        ),
      ),
      Effect.map(toQuestionNoteResultDto),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        QuestionNoteWriteError: failQuestionNoteWrite,
        QuestionNotOnPath: () => questionNotFound,
      }),
    ),
  ClearQuestionNote: ({ params }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          clearQuestionNote(user.id, params.qualificationPathId, params.questionId),
        ),
      ),
      Effect.map(toQuestionNoteResultDto),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyWriteError: failStudyWrite,
      }),
    ),
} satisfies {
  GetQuestionNotes: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.GetQuestionNotes,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.GetQuestionNotes>,
    unknown
  >
  SaveQuestionNote: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.SaveQuestionNote,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.SaveQuestionNote>,
    unknown
  >
  ClearQuestionNote: HttpApiEndpoint.Handler<
    typeof Api.groups.Study.endpoints.ClearQuestionNote,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.Study.endpoints.ClearQuestionNote>,
    unknown
  >
}

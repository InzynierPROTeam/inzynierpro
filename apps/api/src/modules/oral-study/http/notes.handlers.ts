import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { type CursorPage, mapCursorPage } from '~api/lib/cursor-pagination.js'
import { invalidCursor } from '~api/lib/invalid-cursor.js'
import { accountReadLimit, accountWriteLimit, limitByUser } from '~api/lib/rate-limit.js'
import { withContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.service.js'
import {
  failQuestionNoteWrite,
  questionNotFound,
  failStudyRead,
  failStudyWrite,
} from '~api/modules/learning/http/errors.js'
import { toQuestionNoteDto } from '~api/modules/learning/http/mappers.js'
import { clearOralQuestionNote } from '~api/modules/oral-study/application/clear-oral-question-note.command.js'
import { getOralQuestionNotes } from '~api/modules/oral-study/application/oral-question-notes.query.js'
import { saveOralQuestionNote } from '~api/modules/oral-study/application/save-oral-question-note.command.js'
import type { OralQuestionNoteItem } from '~api/modules/oral-study/domain/oral-personal-question.model.js'
import { toOralQuestionNoteItemDto } from '~api/modules/oral-study/http/mappers.js'
import { failPreparationRead, pathAccessDenied } from '~api/modules/preparation/http/errors.js'

const signedQuestionNotesDto = withContentAssetAddresses(
  (page: CursorPage<OralQuestionNoteItem>) => page.data.map(question => question.body),
  (page, addresses) =>
    mapCursorPage(page, question => toOralQuestionNoteItemDto(question, addresses)),
)

export const notesHandlers = {
  GetOralQuestionNotes: ({ params, query }) =>
    limitByUser(accountReadLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          getOralQuestionNotes(
            user.id,
            params.qualificationPathId,
            Option.fromNullishOr(query.categoryId),
            query,
          ),
        ),
      ),
      Effect.flatMap(signedQuestionNotesDto),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        InvalidCursor: () => invalidCursor,
      }),
    ),
  ClearOralQuestionNote: ({ params }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          clearOralQuestionNote(user.id, params.qualificationPathId, params.questionId),
        ),
      ),
      Effect.map(result => ({
        questionId: result.questionId,
        note: Option.match(result.note, { onNone: () => null, onSome: toQuestionNoteDto }),
      })),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyWriteError: failStudyWrite,
      }),
    ),
  SaveOralQuestionNote: ({ params, payload }) =>
    limitByUser(accountWriteLimit).pipe(
      Effect.andThen(
        Effect.flatMap(CurrentUser, user =>
          saveOralQuestionNote(
            user.id,
            params.qualificationPathId,
            params.questionId,
            payload.text,
          ),
        ),
      ),
      Effect.map(result => ({
        questionId: result.questionId,
        note: Option.match(result.note, { onNone: () => null, onSome: toQuestionNoteDto }),
      })),
      Effect.catchTags({
        PreparationReadError: failPreparationRead,
        PathPermissionDenied: () => pathAccessDenied,
        StudyReadError: failStudyRead,
        QuestionNoteWriteError: failQuestionNoteWrite,
        QuestionNotOnPath: () => questionNotFound,
      }),
    ),
} satisfies {
  GetOralQuestionNotes: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.GetOralQuestionNotes,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.OralStudy.endpoints.GetOralQuestionNotes>,
    unknown
  >
  ClearOralQuestionNote: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.ClearOralQuestionNote,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.OralStudy.endpoints.ClearOralQuestionNote>,
    unknown
  >
  SaveOralQuestionNote: HttpApiEndpoint.Handler<
    typeof Api.groups.OralStudy.endpoints.SaveOralQuestionNote,
    HttpApiEndpoint.MiddlewareError<typeof Api.groups.OralStudy.endpoints.SaveOralQuestionNote>,
    unknown
  >
}

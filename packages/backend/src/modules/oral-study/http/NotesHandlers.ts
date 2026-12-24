import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { QuestionNotFound } from '@inzpro/api-contracts/modules/learning/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import * as SharedQuestionNoteResponseMapper from '~backend/modules/learning/http/SharedQuestionNoteResponseMapper.js'
import { clearOralQuestionNote } from '~backend/modules/oral-study/application/ClearOralQuestionNoteCommand.js'
import { getOralQuestionNotes } from '~backend/modules/oral-study/application/OralQuestionNotesQuery.js'
import { saveOralQuestionNote } from '~backend/modules/oral-study/application/SaveOralQuestionNoteCommand.js'
import { toOralQuestionNoteItemDto } from '~backend/modules/oral-study/http/Mappers.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withPageContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

export const notesHandlers = {
  GetOralQuestionNotes: ({ params, query }) =>
    Effect.flatMap(CurrentUser, user =>
      getOralQuestionNotes(
        user.id,
        params.qualificationPathId,
        Option.fromNullishOr(query.categoryId),
        query,
      ),
    ).pipe(
      Effect.flatMap(
        withPageContentAssetAddresses(question => [question.body], toOralQuestionNoteItemDto),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
        InvalidCursor: () => invalidCursor,
      }),
    ),
  ClearOralQuestionNote: ({ params }) =>
    Effect.flatMap(CurrentUser, user =>
      clearOralQuestionNote(user.id, params.qualificationPathId, params.questionId),
    ).pipe(
      Effect.map(result => ({
        questionId: result.questionId,
        note: Option.match(result.note, {
          onNone: () => null,
          onSome: SharedQuestionNoteResponseMapper.toResponse,
        }),
      })),
      Effect.catchTags({ PathPermissionDenied: () => Effect.fail(new PathAccessDenied()) }),
    ),
  SaveOralQuestionNote: ({ params, payload }) =>
    Effect.flatMap(CurrentUser, user =>
      saveOralQuestionNote(user.id, params.qualificationPathId, params.questionId, payload.text),
    ).pipe(
      Effect.map(result => ({
        questionId: result.questionId,
        note: Option.match(result.note, {
          onNone: () => null,
          onSome: SharedQuestionNoteResponseMapper.toResponse,
        }),
      })),
      Effect.catchTags({
        PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
        QuestionNotOnPath: () => Effect.fail(new QuestionNotFound()),
      }),
    ),
} satisfies {
  GetOralQuestionNotes: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.GetOralQuestionNotes,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.GetOralQuestionNotes
    >,
    unknown
  >
  ClearOralQuestionNote: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.ClearOralQuestionNote,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.ClearOralQuestionNote
    >,
    unknown
  >
  SaveOralQuestionNote: HttpApiEndpoint.Handler<
    typeof ServerApi.groups.OralStudy.endpoints.SaveOralQuestionNote,
    HttpApiEndpoint.MiddlewareError<
      typeof ServerApi.groups.OralStudy.endpoints.SaveOralQuestionNote
    >,
    unknown
  >
}

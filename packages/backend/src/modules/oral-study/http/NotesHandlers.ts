import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import type { HttpApiEndpoint } from 'effect/http-api'
import { withPageContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import { questionNotFound } from '~backend/modules/learning/http/Errors.js'
import { toQuestionNoteDto } from '~backend/modules/learning/http/Mappers.js'
import { clearOralQuestionNote } from '~backend/modules/oral-study/application/ClearOralQuestionNoteCommand.js'
import { getOralQuestionNotes } from '~backend/modules/oral-study/application/OralQuestionNotesQuery.js'
import { saveOralQuestionNote } from '~backend/modules/oral-study/application/SaveOralQuestionNoteCommand.js'
import { toOralQuestionNoteItemDto } from '~backend/modules/oral-study/http/Mappers.js'
import { pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
} from '~backend/runtime/http/RateLimit.js'
import type { ServerApi } from '~backend/runtime/http/ServerApi.js'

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
      Effect.flatMap(
        withPageContentAssetAddresses(question => [question.body], toOralQuestionNoteItemDto),
      ),
      Effect.catchTags({
        PathPermissionDenied: () => pathAccessDenied,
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
      Effect.catchTags({ PathPermissionDenied: () => pathAccessDenied }),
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
        PathPermissionDenied: () => pathAccessDenied,
        QuestionNotOnPath: () => questionNotFound,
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

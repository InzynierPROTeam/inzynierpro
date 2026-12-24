import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withPageContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import {
  getChangedOralQuestions,
  getChangedWrittenQuestions,
} from '../application/ChangedQuestionsQuery.js'
import { materialUpdateNotFound } from './Errors.js'
import { toChangedOralQuestionDto, toChangedWrittenQuestionDto } from './Mappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'MaterialUpdates', handlers =>
  handlers
    .handle('GetChangedWrittenQuestions', ({ params, query }) =>
      Effect.flatMap(CurrentUser, user =>
        getChangedWrittenQuestions(
          user.id,
          params.qualificationPathId,
          params.materialUpdateId,
          query,
        ),
      ).pipe(
        Effect.map(page => mapCursorPage(page, toChangedWrittenQuestionDto)),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          MaterialUpdateNotFound: () => materialUpdateNotFound,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetChangedOralQuestions', ({ params, query }) =>
      Effect.flatMap(CurrentUser, user =>
        getChangedOralQuestions(
          user.id,
          params.qualificationPathId,
          params.materialUpdateId,
          query,
        ),
      ).pipe(
        Effect.flatMap(
          withPageContentAssetAddresses(question => [question.body], toChangedOralQuestionDto),
        ),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          MaterialUpdateNotFound: () => materialUpdateNotFound,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    ),
)

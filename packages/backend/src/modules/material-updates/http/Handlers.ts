import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { withPageContentAssetAddresses } from '~backend/modules/learning-content/application/ContentAssetAddressesProjection.js'
import { failPreparationRead, pathAccessDenied } from '~backend/modules/preparation/http/Errors.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { accountReadLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'

import {
  getChangedOralQuestions,
  getChangedWrittenQuestions,
} from '../application/ChangedQuestionsQuery.js'
import { failMaterialUpdatesRead, materialUpdateNotFound } from './Errors.js'
import { toChangedOralQuestionDto, toChangedWrittenQuestionDto } from './Mappers.js'

export const layer = HttpApiBuilder.group(Api, 'MaterialUpdates', handlers =>
  handlers
    .handle('GetChangedWrittenQuestions', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            getChangedWrittenQuestions(
              user.id,
              params.qualificationPathId,
              params.materialUpdateId,
              query,
            ),
          ),
        ),
        Effect.map(page => mapCursorPage(page, toChangedWrittenQuestionDto)),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          MaterialUpdatesReadError: failMaterialUpdatesRead,
          MaterialUpdateNotFound: () => materialUpdateNotFound,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetChangedOralQuestions', ({ params, query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            getChangedOralQuestions(
              user.id,
              params.qualificationPathId,
              params.materialUpdateId,
              query,
            ),
          ),
        ),
        Effect.flatMap(
          withPageContentAssetAddresses(question => [question.body], toChangedOralQuestionDto),
        ),
        Effect.catchTags({
          PreparationReadError: failPreparationRead,
          PathPermissionDenied: () => pathAccessDenied,
          MaterialUpdatesReadError: failMaterialUpdatesRead,
          MaterialUpdateNotFound: () => materialUpdateNotFound,
          InvalidCursor: () => invalidCursor,
        }),
      ),
    ),
)

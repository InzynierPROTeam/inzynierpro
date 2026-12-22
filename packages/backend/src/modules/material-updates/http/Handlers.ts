import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~api/lib/cursor-pagination.js'
import { invalidCursor } from '~api/lib/invalid-cursor.js'
import { accountReadLimit, limitByUser } from '~api/lib/rate-limit.js'
import { withPageContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.projection.js'
import { failPreparationRead, pathAccessDenied } from '~api/modules/preparation/http/errors.js'

import {
  getChangedOralQuestions,
  getChangedWrittenQuestions,
} from '../application/changed-questions.query.js'
import { failMaterialUpdatesRead, materialUpdateNotFound } from './errors.js'
import { toChangedOralQuestionDto, toChangedWrittenQuestionDto } from './mappers.js'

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

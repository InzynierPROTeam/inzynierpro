import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Layer } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { type CursorPage, mapCursorPage } from '~api/lib/cursor-pagination.js'
import { invalidCursor } from '~api/lib/invalid-cursor.js'
import { accountReadLimit, limitByUser } from '~api/lib/rate-limit.js'
import { withContentAssetAddresses } from '~api/modules/learning-content/application/content-asset-addresses.service.js'
import { ContentAssetReaderLive } from '~api/modules/learning-content/infrastructure/content-asset.reader.postgres.js'
import { failPreparationRead, pathAccessDenied } from '~api/modules/preparation/http/errors.js'
import { PreparationReaderLive } from '~api/modules/preparation/infrastructure/preparation.reader.postgres.js'

import {
  getChangedOralQuestions,
  getChangedWrittenQuestions,
} from '../application/changed-questions.query.js'
import type { ChangedOralQuestion } from '../domain/changed-question.model.js'
import { MaterialUpdateReaderLive } from '../infrastructure/material-update.reader.postgres.js'
import { failMaterialUpdatesRead, materialUpdateNotFound } from './errors.js'
import { toChangedOralQuestionDto } from './mappers.js'

const signedChangedOralQuestionsDto = withContentAssetAddresses(
  (page: CursorPage<ChangedOralQuestion>) => page.data.map(question => question.body),
  (page, addresses) =>
    mapCursorPage(page, question => toChangedOralQuestionDto(question, addresses)),
)

export const MaterialUpdatesLive = HttpApiBuilder.group(Api, 'MaterialUpdates', handlers =>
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
        Effect.flatMap(signedChangedOralQuestionsDto),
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

export const MaterialUpdatesRequestServices = Layer.mergeAll(
  ContentAssetReaderLive,
  MaterialUpdateReaderLive,
  PreparationReaderLive,
)

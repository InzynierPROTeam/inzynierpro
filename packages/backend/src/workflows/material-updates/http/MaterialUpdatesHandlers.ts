import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { MaterialUpdateNotFound } from '@inzpro/api-contracts/modules/material-updates/errors'
import { PathAccessDenied } from '@inzpro/api-contracts/modules/preparation/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'
import { withPageContentAssetAddresses } from '~backend/runtime/storage/ContentAssetAddressesProjection.js'

import * as GetChangedOralQuestionsQuery from '../application/GetChangedOralQuestionsQuery.js'
import * as GetChangedWrittenQuestionsQuery from '../application/GetChangedWrittenQuestionsQuery.js'
import * as MaterialUpdateResponseMapper from './MaterialUpdateResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'MaterialUpdates', handlers =>
  handlers
    .handle('GetChangedWrittenQuestions', ({ params, query }) =>
      Effect.flatMap(CurrentUser, user =>
        GetChangedWrittenQuestionsQuery.execute({
          userId: user.id,
          pathId: params.qualificationPathId,
          materialUpdateId: params.materialUpdateId,
          page: query,
        }),
      ).pipe(
        Effect.map(page =>
          mapCursorPage(page, MaterialUpdateResponseMapper.toChangedWrittenQuestionResponse),
        ),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          MaterialUpdateNotFound: () => Effect.fail(new MaterialUpdateNotFound()),
          InvalidCursor: () => invalidCursor,
        }),
      ),
    )
    .handle('GetChangedOralQuestions', ({ params, query }) =>
      Effect.flatMap(CurrentUser, user =>
        GetChangedOralQuestionsQuery.execute({
          userId: user.id,
          pathId: params.qualificationPathId,
          materialUpdateId: params.materialUpdateId,
          page: query,
        }),
      ).pipe(
        Effect.flatMap(
          withPageContentAssetAddresses(
            question => [question.body],
            MaterialUpdateResponseMapper.toChangedOralQuestionResponse,
          ),
        ),
        Effect.catchTags({
          PathPermissionDenied: () => Effect.fail(new PathAccessDenied()),
          MaterialUpdateNotFound: () => Effect.fail(new MaterialUpdateNotFound()),
          InvalidCursor: () => invalidCursor,
        }),
      ),
    ),
)

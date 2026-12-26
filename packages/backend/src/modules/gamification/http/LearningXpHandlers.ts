import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/runtime/database/CursorPagination.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { ProgressReader } from '../application/ports/ProgressReader.js'
import * as GamificationResponseMapper from './GamificationResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'LearningXp', handlers =>
  handlers
    .handle('GetLearningXp', () =>
      Effect.gen(function* () {
        const currentUser = yield* CurrentUser
        const progressReader = yield* ProgressReader

        return GamificationResponseMapper.toLearningXpResponse(
          yield* progressReader.learningXp(currentUser.id),
        )
      }),
    )
    .handle('GetXpHistory', ({ query }) =>
      Effect.gen(function* () {
        const currentUser = yield* CurrentUser
        const progressReader = yield* ProgressReader
        const page = yield* progressReader.xpHistory(currentUser.id, query)

        return mapCursorPage(page, GamificationResponseMapper.toXpHistoryEntryResponse)
      }).pipe(Effect.catchTags({ InvalidCursor: () => invalidCursor })),
    ),
)

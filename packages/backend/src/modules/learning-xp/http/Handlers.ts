import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { accountLearningXp } from '../application/LearningXpQuery.js'
import { XpReader } from '../application/LearningXpReader.js'
import { toEarnedBadgeDto, toXpHistoryEntryDto } from './Mappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'LearningXp', handlers =>
  handlers
    .handle('GetLearningXp', () =>
      Effect.flatMap(CurrentUser, user => accountLearningXp(user.id)).pipe(
        Effect.map(({ total, badges }) => ({ total, badges: badges.map(toEarnedBadgeDto) })),
      ),
    )
    .handle('GetXpHistory', ({ query }) =>
      Effect.flatMap(CurrentUser, user =>
        XpReader.use(xpReader => xpReader.history(user.id, query)),
      ).pipe(
        Effect.map(page => mapCursorPage(page, toXpHistoryEntryDto)),
        Effect.catchTags({ InvalidCursor: () => invalidCursor }),
      ),
    ),
)

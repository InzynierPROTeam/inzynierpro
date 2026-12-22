import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~backend/database/CursorPagination.js'
import { invalidCursor } from '~backend/runtime/http/InvalidCursor.js'
import { accountReadLimit, limitByUser } from '~backend/runtime/http/RateLimit.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { accountLearningXp } from '../application/LearningXpQuery.js'
import { XpReader } from '../application/LearningXpReader.js'
import { toEarnedBadgeDto, toXpHistoryEntryDto } from './Mappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'LearningXp', handlers =>
  handlers
    .handle('GetLearningXp', () =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(Effect.flatMap(CurrentUser, user => accountLearningXp(user.id))),
        Effect.map(({ total, badges }) => ({ total, badges: badges.map(toEarnedBadgeDto) })),
      ),
    )
    .handle('GetXpHistory', ({ query }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            XpReader.use(xpReader => xpReader.history(user.id, query)),
          ),
        ),
        Effect.map(page => mapCursorPage(page, toXpHistoryEntryDto)),
        Effect.catchTags({ InvalidCursor: () => invalidCursor }),
      ),
    ),
)

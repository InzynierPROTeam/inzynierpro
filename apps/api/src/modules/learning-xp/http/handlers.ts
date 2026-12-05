import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapCursorPage } from '~api/lib/cursor-pagination.js'
import { invalidCursor } from '~api/lib/invalid-cursor.js'
import { accountReadLimit, limitByUser } from '~api/lib/rate-limit.js'

import { accountLearningXp } from '../application/learning-xp.query.js'
import { XpReader } from '../application/learning-xp.reader.js'
import { XpReaderLive } from '../infrastructure/learning-xp.reader.postgres.js'
import { failXpRead } from './errors.js'
import { toEarnedBadgeDto, toXpHistoryEntryDto } from './mappers.js'

export const LearningXpLive = HttpApiBuilder.group(Api, 'LearningXp', handlers =>
  handlers
    .handle('GetLearningXp', () =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(Effect.flatMap(CurrentUser, user => accountLearningXp(user.id))),
        Effect.map(({ total, badges }) => ({ total, badges: badges.map(toEarnedBadgeDto) })),
        Effect.catchTags({ XpReadError: failXpRead }),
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
        Effect.catchTags({ XpReadError: failXpRead, InvalidCursor: () => invalidCursor }),
      ),
    ),
)

export const LearningXpRequestServices = XpReaderLive

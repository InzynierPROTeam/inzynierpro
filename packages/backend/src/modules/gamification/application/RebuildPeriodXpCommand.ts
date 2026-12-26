import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Equal } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as XpPeriodPolicy from '../domain/XpPeriodPolicy.js'
import { XpLedgerRepository } from './ports/XpLedgerRepository.js'

export const execute = Effect.fn('Gamification.RebuildPeriodXpCommand.execute')(function* () {
  const transaction = yield* Transaction
  const userLocks = yield* UserLocks
  const xpLedgerRepository = yield* XpLedgerRepository

  const rebuild = Effect.fnUntraced(function* (userId: UserId) {
    yield* userLocks.lockUser(userId)
    yield* xpLedgerRepository.lockPeriodTotals

    const replayed = XpPeriodPolicy.xpPeriodStandingsOf(yield* xpLedgerRepository.ledger(userId))

    const stored = XpPeriodPolicy.inPeriodOrder(yield* xpLedgerRepository.periodStandings(userId))

    if (Equal.equals(stored, replayed)) {
      return false
    }

    yield* xpLedgerRepository.replacePeriodStandings(userId, replayed)

    return true
  })

  const userIds = yield* xpLedgerRepository.userIds

  const rebuiltUserIds = yield* Effect.filter(userIds, userId =>
    transaction
      .run(rebuild(userId))
      .pipe(
        Effect.tap(differed =>
          differed
            ? Effect.logInfo('Period XP rebuilt from the ledger').pipe(
                Effect.annotateLogs({ 'user.id': userId }),
              )
            : Effect.void,
        ),
      ),
  )

  yield* Effect.logInfo('Period XP checked against the ledger').pipe(
    Effect.annotateLogs({
      'app.xp.checked_users': userIds.length,
      'app.xp.rebuilt_user_ids': rebuiltUserIds,
    }),
  )

  return { checkedUsers: userIds.length, rebuiltUserIds }
})

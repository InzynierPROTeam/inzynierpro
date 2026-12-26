import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Equal } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'

import * as XpPeriodPolicy from '../domain/XpPeriodPolicy.js'
import { XpLedgerRepository } from './ports/XpLedgerRepository.js'

export const execute = Effect.fn('RebuildPeriodXpCommand.execute')(function* () {
  const transaction = yield* Transaction
  const xpLedgerRepository = yield* XpLedgerRepository

  const rebuild = Effect.fnUntraced(function* (userId: UserId) {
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

  const rebuiltUserIds = yield* Effect.filter(userIds, userId => transaction.run(rebuild(userId)))

  yield* Effect.logInfo('Period XP checked against the ledger').pipe(
    Effect.annotateLogs({
      'app.xp.checked_users': userIds.length,
      'app.xp.rebuilt_user_ids': rebuiltUserIds,
    }),
  )

  return { checkedUsers: userIds.length, rebuiltUserIds }
})

import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { DateTime, Effect, Layer, Logger, References } from 'effect'
import { UserLocks } from '~backend/modules/identity/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { type Journal, makeJournal } from '~backend/testing/Journal.js'

import * as XpPeriodPolicy from '../domain/XpPeriodPolicy.js'
import { XpLedgerRepository } from './ports/XpLedgerRepository.js'
import * as RebuildPeriodXpCommand from './RebuildPeriodXpCommand.js'

const agreeing = UserId.make('0190a000-0000-7000-8000-000000000001')
const differing = UserId.make('0190a000-0000-7000-8000-000000000002')

const ledger = [
  {
    amount: LearningXp.make(10),
    examSessionId: ExamSessionId.make('90000000-0000-7000-8000-000000000001'),
    awardedAt: DateTime.makeUnsafe('2026-11-13T10:00:00.000Z'),
    recordedAt: DateTime.makeUnsafe('2026-11-13T10:00:01.000Z'),
  },
]

const replayed = XpPeriodPolicy.xpPeriodStandingsOf(ledger)

const userLocksOf = (journal: Journal) =>
  Layer.mock(UserLocks, { lockUser: userId => journal.note(`lock account ${userId}`) })

describe('RebuildPeriodXpCommand', () => {
  it.effect('rewrites only the totals that differ, locking the account and then the totals', () => {
    const journal = makeJournal()

    const ledgerRepository = Layer.mock(XpLedgerRepository, {
      userIds: Effect.succeed([agreeing, differing]),
      lockPeriodTotals: journal.note('lock totals'),
      ledger: () => Effect.succeed(ledger),
      periodStandings: userId =>
        Effect.succeed(userId === agreeing ? replayed.toReversed() : replayed.slice(1)),
      replacePeriodStandings: (userId, standings) =>
        journal.note(`replace ${userId} with ${standings.length}`),
    })

    return Effect.gen(function* () {
      expect(yield* RebuildPeriodXpCommand.execute()).toEqual({
        checkedUsers: 2,
        rebuiltUserIds: [differing],
      })

      expect(journal.entries).toEqual([
        'begin',
        `lock account ${agreeing}`,
        'lock totals',
        'commit',
        'begin',
        `lock account ${differing}`,
        'lock totals',
        `replace ${differing} with 4`,
        'commit',
      ])
    }).pipe(
      Effect.provide(Layer.mergeAll(journal.transaction, userLocksOf(journal), ledgerRepository)),
    )
  })

  it.effect('names each rebuilt account once it commits, even when a later one fails', () => {
    const journal = makeJournal()
    const failing = UserId.make('0190a000-0000-7000-8000-000000000003')

    const logger = Logger.make(({ fiber, message }) => {
      const { 'user.id': userId } = fiber.getRef(References.CurrentLogAnnotations)

      journal.entries.push(`${String(message)} ${String(userId)}`)
    })

    const ledgerRepository = Layer.mock(XpLedgerRepository, {
      userIds: Effect.succeed([differing, failing]),
      lockPeriodTotals: Effect.void,
      ledger: userId =>
        userId === failing
          ? Effect.fail(new InfrastructureError({ service: 'XpLedgerRepository', cause: 'down' }))
          : Effect.succeed(ledger),
      periodStandings: () => Effect.succeed([]),
      replacePeriodStandings: () => Effect.void,
    })

    return Effect.gen(function* () {
      const failure = yield* Effect.flip(RebuildPeriodXpCommand.execute())

      expect(failure).toBeInstanceOf(InfrastructureError)

      expect(journal.entries).toEqual([
        'begin',
        `lock account ${differing}`,
        'commit',
        `Period XP rebuilt from the ledger ${differing}`,
        'begin',
        `lock account ${failing}`,
        'rollback',
      ])
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          journal.transaction,
          userLocksOf(journal),
          ledgerRepository,
          Logger.layer([logger]),
        ),
      ),
    )
  })
})

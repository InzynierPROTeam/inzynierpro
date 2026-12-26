import { describe, expect, it } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { DateTime, Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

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

describe('RebuildPeriodXpCommand', () => {
  it.effect('rewrites only the totals that differ, each account behind the lock', () => {
    const journal = makeJournal()

    const ledgerRepository = Layer.mock(XpLedgerRepository, {
      userIds: Effect.succeed([agreeing, differing]),
      lockPeriodTotals: journal.note('lock'),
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
        'lock',
        'commit',
        'begin',
        'lock',
        `replace ${differing} with 4`,
        'commit',
      ])
    }).pipe(Effect.provide(Layer.mergeAll(journal.transaction, ledgerRepository)))
  })
})

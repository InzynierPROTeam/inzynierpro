import { expect } from '@effect/vitest'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { rankingSize } from '@inzpro/domain/modules/rankings/ranking'
import { Array as Arr, DateTime, Effect, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { RankingReader } from '../../application/ports/RankingReader.js'
import { XpLedgerRepository } from '../../application/ports/XpLedgerRepository.js'
import { examSessionXp, type XpPeriod } from '../../domain/XpAward.js'
import * as Gamification from '../../layers.js'
import { newAccount } from '../../testing/Learners.js'

const ownPeriod = SecureRandom.SecureRandom.use(secureRandom => secureRandom.uuidV7()).pipe(
  Effect.map((key): XpPeriod => ({ kind: examSessionXp, key })),
)

const reach = (userId: UserId, period: XpPeriod, total: number, hour = 10) =>
  XpLedgerRepository.use(ledger =>
    ledger.addPeriodXp(
      userId,
      [{ ...period, total: LearningXp.make(total) }],
      DateTime.makeUnsafe(`2026-11-13T${String(hour).padStart(2, '0')}:00:00.000Z`),
    ),
  )

integration('the SQL ranking reader', shared => {
  shared.layer(onTestDatabase(Gamification.adapters))(it => {
    it.effect('orders by XP, then by who reached it first, then by account', () =>
      Effect.gen(function* () {
        const rankingReader = yield* RankingReader
        const period = yield* ownPeriod

        const [late, early, best, unranked] = [
          yield* newAccount,
          yield* newAccount,
          yield* newAccount,
          yield* newAccount,
        ]

        const tied = [yield* newAccount, yield* newAccount].toSorted()

        yield* reach(late, period, 10, 12)
        yield* reach(early, period, 10, 9)
        yield* reach(best, period, 20, 15)

        for (const userId of tied) {
          yield* reach(userId, period, 5)
        }

        yield* reach(unranked, { kind: 'week', key: period.key }, 50)
        yield* reach(unranked, yield* ownPeriod, 50)

        const { top, viewer } = yield* rankingReader.standings(period, late)

        expect(top.map(({ userId, position }) => [userId, position])).toEqual(
          [best, early, late, ...tied].map((userId, index) => [userId, index + 1]),
        )
        expect(viewer).toMatchObject(Option.some({ userId: late, position: 3, xp: 10 }))
        expect((yield* rankingReader.standings(period, unranked)).viewer).toEqual(Option.none())
      }),
    )

    it.effect('leaves out an account that asked to be deleted, the viewer’s place included', () =>
      Effect.gen(function* () {
        const rankingReader = yield* RankingReader
        const period = yield* ownPeriod
        const leaving = yield* signedInVisitor
        const viewer = yield* newAccount

        yield* reach(leaving.userId, period, 20)
        yield* reach(viewer, period, 10)
        yield* leaving.client.AccountDeletion.DeleteAccount()

        const standings = yield* rankingReader.standings(period, viewer)

        expect(standings.top.map(({ userId }) => userId)).toEqual([viewer])
        expect(standings.viewer).toMatchObject(Option.some({ position: 1 }))
      }),
    )

    it.effect('lists the top learners and still places a viewer outside them', () =>
      Effect.gen(function* () {
        const rankingReader = yield* RankingReader
        const period = yield* ownPeriod

        const learners = yield* Effect.forEach(Arr.range(0, rankingSize), () => newAccount, {
          concurrency: 10,
        })

        yield* Effect.forEach(
          learners,
          (userId, index) => reach(userId, period, rankingSize + 1 - index),
          { concurrency: 3 },
        )

        const { top, viewer } = yield* rankingReader.standings(period, learners.at(-1)!)

        expect(top).toHaveLength(rankingSize)
        expect(viewer).toMatchObject(Option.some({ position: rankingSize + 1, xp: 1 }))
      }),
    )
  })
})

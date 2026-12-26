import { expect } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Layer } from 'effect'
import { learningStreaks } from '~backend/database/tables/gamification.js'
import * as Identity from '~backend/modules/identity/layers.js'
import { AccountDeletion } from '~backend/modules/identity/public.js'
import * as Notifications from '~backend/modules/notifications/layers.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { lockTable, overlap, overlapInTurn } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { GamificationAccountData } from '../application/GamificationAccountData.js'
import { LearningRewards } from '../application/LearningRewards.js'
import { StreakRepository } from '../application/ports/StreakRepository.js'
import { XpLedgerRepository } from '../application/ports/XpLedgerRepository.js'
import * as RebuildPeriodXpCommand from '../application/RebuildPeriodXpCommand.js'
import { allTimeXpPeriod } from '../domain/XpAward.js'
import * as XpPeriodPolicy from '../domain/XpPeriodPolicy.js'
import * as Gamification from '../layers.js'
import { activityOf, writtenAnswer } from './Activity.js'
import { newAccount } from './Learners.js'

const modules = Gamification.services.pipe(
  Layer.provide(Notifications.services),
  Layer.provideMerge(Identity.services),
  Layer.provideMerge(
    Layer.mergeAll(Gamification.adapters, Notifications.adapters, Identity.adapters),
  ),
)

const study = (userId: UserId, question: number, answeredAt: string) =>
  LearningRewards.use(learningRewards =>
    learningRewards.record(
      activityOf({
        userId,
        pathId: QualificationPathId.make('10000000-0000-7000-8000-000000000001'),
        examSessionId: ExamSessionId.make('90000000-0000-7000-8000-000000000001'),
        answers: [writtenAnswer(question, DateTime.makeUnsafe(answeredAt))],
      }),
    ),
  )

const standingsOf = (userId: UserId) =>
  XpLedgerRepository.use(xpLedgerRepository => xpLedgerRepository.periodStandings(userId)).pipe(
    Effect.map(XpPeriodPolicy.inPeriodOrder),
  )

const replayOf = (userId: UserId) =>
  XpLedgerRepository.use(xpLedgerRepository => xpLedgerRepository.ledger(userId)).pipe(
    Effect.map(XpPeriodPolicy.xpPeriodStandingsOf),
  )

integration('rebuilding period XP from the ledger', shared => {
  shared.layer(onTestDatabase(modules))(it => {
    it.effect('finds the totals the awards built in agreement, and restores drifted ones', () =>
      Effect.gen(function* () {
        const learner = yield* newAccount
        const other = yield* newAccount
        const xpLedgerRepository = yield* XpLedgerRepository

        yield* study(learner, 1, '2026-11-01T22:59:00.000Z')
        yield* study(learner, 2, '2026-11-01T23:00:00.000Z')
        yield* study(other, 1, '2026-11-01T23:00:00.000Z')

        const awarded = yield* standingsOf(learner)

        expect(awarded.filter(({ kind }) => kind === 'week')).toHaveLength(2)
        expect((yield* RebuildPeriodXpCommand.execute()).rebuiltUserIds).not.toContain(learner)

        yield* xpLedgerRepository.addPeriodXp(
          learner,
          [{ ...allTimeXpPeriod, total: LearningXp.make(99) }],
          DateTime.makeUnsafe('2026-11-05T10:00:00.000Z'),
        )

        const { rebuiltUserIds } = yield* RebuildPeriodXpCommand.execute()

        expect(rebuiltUserIds).toContain(learner)
        expect(rebuiltUserIds).not.toContain(other)
        expect(yield* standingsOf(learner)).toEqual(awarded)
      }),
    )

    it.effect('waits for an award in progress and keeps it in the totals', () =>
      Effect.gen(function* () {
        const learner = yield* newAccount

        yield* study(learner, 1, '2026-11-13T10:00:00.000Z')
        const before = yield* standingsOf(learner)

        const [, rebuild] = yield* overlap(
          study(learner, 2, '2026-11-13T11:00:00.000Z'),
          RebuildPeriodXpCommand.execute(),
        )

        const after = yield* standingsOf(learner)

        expect(rebuild.rebuiltUserIds).not.toContain(learner)
        expect(after).not.toEqual(before)
        expect(after).toEqual(yield* replayOf(learner))
      }),
    )

    it.effect('waits for the cleanup of an account instead of deadlocking with it', () =>
      Effect.gen(function* () {
        const transaction = yield* Transaction
        const accountDeletion = yield* AccountDeletion
        const gamificationAccountData = yield* GamificationAccountData
        const streakRepository = yield* StreakRepository
        const xpLedgerRepository = yield* XpLedgerRepository
        const learner = yield* newAccount

        yield* study(learner, 1, '2026-11-13T10:00:00.000Z')

        yield* xpLedgerRepository.addPeriodXp(
          learner,
          [{ ...allTimeXpPeriod, total: LearningXp.make(99) }],
          DateTime.makeUnsafe('2026-11-13T10:00:00.000Z'),
        )

        yield* accountDeletion.request(learner)

        const cleanUp = transaction.run(
          Effect.gen(function* () {
            yield* accountDeletion.lockPending(learner)
            yield* streakRepository.deleteAccount(learner)
            yield* gamificationAccountData.forgetAccount(learner)
            yield* accountDeletion.deleteUser(learner)
          }),
        )

        const [, [, rebuild]] = yield* overlapInTurn(
          lockTable(learningStreaks),
          cleanUp,
          RebuildPeriodXpCommand.execute(),
        )

        expect(rebuild.rebuiltUserIds).not.toContain(learner)
        expect(yield* standingsOf(learner)).toEqual([])
      }),
    )
  })
})

import { expect } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { BadgeCode } from '@inzpro/domain/modules/learning-xp/badge'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import {
  badgeXpReason,
  quizCheckXpReason,
  writtenAnswerXpReason,
  type XpReason,
} from '@inzpro/domain/modules/learning-xp/xp-reason'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { BridgeCount, DailyAnswerCount, StreakLength } from '@inzpro/domain/modules/streak/streak'
import { DateTime, Effect, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ProgressReader } from '../../application/ports/ProgressReader.js'
import { StreakRepository } from '../../application/ports/StreakRepository.js'
import { XpLedgerRepository } from '../../application/ports/XpLedgerRepository.js'
import { allTimeXpPeriod } from '../../domain/XpAward.js'
import * as Gamification from '../../layers.js'
import { newAccount } from '../../testing/Learners.js'

const at = (iso: string) => DateTime.makeUnsafe(iso)

const add = (
  userId: UserId,
  awardKey: string,
  awardedAt: string,
  reason: XpReason,
  badgeCode?: BadgeCode,
) =>
  XpLedgerRepository.use(xpLedgerRepository => {
    const award = {
      userId,
      awardKey,
      reason,
      amount: LearningXp.make(2),
      awardedAt: at(awardedAt),
      pathId: QualificationPathId.make('10000000-0000-7000-8000-000000000001'),
      examSessionId: ExamSessionId.make('90000000-0000-7000-8000-000000000001'),
    }

    return xpLedgerRepository.recordAwards(
      [badgeCode === undefined ? award : { ...award, reason: badgeXpReason, badgeCode }],
      at(awardedAt),
    )
  })

const earnBadge = (userId: UserId, badgeCode: BadgeCode, awardedAt: string) =>
  add(userId, badgeCode, awardedAt, badgeXpReason, badgeCode)

integration('the SQL progress reader', shared => {
  shared.layer(onTestDatabase(Gamification.adapters))(it => {
    it.effect('reads the all-time XP and the badges of one account, oldest first', () =>
      Effect.gen(function* () {
        const progressReader = yield* ProgressReader
        const xpLedgerRepository = yield* XpLedgerRepository
        const learner = yield* newAccount
        const other = yield* newAccount

        expect(yield* progressReader.learningXp(learner)).toEqual({ total: 0, badges: [] })

        yield* earnBadge(learner, 'streak_7', '2026-11-12T10:00:00.000Z')
        yield* earnBadge(learner, 'xp_500', '2026-11-11T10:00:00.000Z')
        yield* earnBadge(other, 'xp_1000', '2026-11-10T10:00:00.000Z')
        yield* xpLedgerRepository.addPeriodXp(
          learner,
          [
            { ...allTimeXpPeriod, total: LearningXp.make(4) },
            { kind: 'week', key: allTimeXpPeriod.key, total: LearningXp.make(100) },
            { kind: allTimeXpPeriod.kind, key: 'other', total: LearningXp.make(100) },
          ],
          at('2026-11-12T10:00:00.000Z'),
        )

        expect(yield* progressReader.learningXp(learner)).toEqual({
          total: 4,
          badges: [
            { code: 'xp_500', earnedAt: at('2026-11-11T10:00:00.000Z') },
            { code: 'streak_7', earnedAt: at('2026-11-12T10:00:00.000Z') },
          ],
        })
      }),
    )

    it.effect('reads the streak of one account with the answers of the day asked for', () =>
      Effect.gen(function* () {
        const progressReader = yield* ProgressReader
        const streakRepository = yield* StreakRepository
        const learner = yield* newAccount
        const other = yield* newAccount
        const today = at('2026-11-12T23:00:00.000Z')
        const yesterday = at('2026-11-11T23:00:00.000Z')

        const record = {
          currentStreak: StreakLength.make(1),
          longestStreak: StreakLength.make(1),
          lastQualifyingDay: yesterday,
        }

        for (const userId of [learner, other]) {
          yield* streakRepository.addDailyAnswers(userId, today, DailyAnswerCount.make(2))
          yield* streakRepository.storeBridgeCount(userId, BridgeCount.make(1))
        }

        yield* streakRepository.storeStreak(learner, record)

        expect(yield* progressReader.streakState(learner, today)).toEqual({
          record: Option.some(record),
          todayAnswerCount: 2,
          bridgeCount: 1,
        })
        expect(yield* progressReader.streakState(learner, yesterday)).toMatchObject({
          todayAnswerCount: 0,
        })
        expect(yield* progressReader.streakState(yield* newAccount, today)).toEqual({
          record: Option.none(),
          todayAnswerCount: 0,
          bridgeCount: 0,
        })
      }),
    )

    it.effect('sums the history per Warsaw day and reason, newest first, in pages', () =>
      Effect.gen(function* () {
        const progressReader = yield* ProgressReader
        const learner = yield* newAccount
        const other = yield* newAccount

        yield* add(learner, 'a', '2026-11-11T23:00:00.000Z', writtenAnswerXpReason)
        yield* add(learner, 'b', '2026-11-12T22:59:59.000Z', writtenAnswerXpReason)
        yield* add(learner, 'c', '2026-11-12T23:00:00.000Z', writtenAnswerXpReason)
        yield* add(learner, 'd', '2026-11-12T10:00:00.000Z', quizCheckXpReason)
        yield* earnBadge(learner, 'xp_500', '2026-11-12T09:00:00.000Z')
        yield* add(other, 'a', '2026-11-12T10:00:00.000Z', writtenAnswerXpReason)

        const limit = PageLimit.make(3)
        const first = yield* progressReader.xpHistory(learner, { limit })

        const second = yield* progressReader.xpHistory(learner, {
          limit,
          cursor: first.meta.nextCursor!,
        })

        expect(
          [...first.data, ...second.data].map(entry => [
            entry.reason,
            entry.xp,
            entry.awardCount,
            Option.getOrNull(entry.badgeCode),
          ]),
        ).toEqual([
          ['written_answer', 2, 1, null],
          ['written_answer', 4, 2, null],
          ['quiz_check', 2, 1, null],
          ['badge', 2, 1, 'xp_500'],
        ])
        expect(first.data).toHaveLength(3)
        expect(second.meta.hasMore).toBe(false)
      }),
    )
  })
})

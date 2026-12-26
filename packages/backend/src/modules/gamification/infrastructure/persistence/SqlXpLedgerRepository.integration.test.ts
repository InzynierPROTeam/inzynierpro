import { expect } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import {
  finishedExamXpReason,
  quizCheckXpReason,
} from '@inzpro/domain/modules/learning-xp/xp-reason'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, DateTime, Effect, Option } from 'effect'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'

import { XpLedgerRepository } from '../../application/ports/XpLedgerRepository.js'
import { allTimeXpPeriod, DailyXpAwardLimit, type XpAward } from '../../domain/XpAward.js'
import * as Gamification from '../../layers.js'
import { newAccount } from '../../testing/Learners.js'

const at = (iso: string) => DateTime.makeUnsafe(iso)

const award = (userId: UserId, awardKey: string, awardedAt = '2026-11-13T10:00:00.000Z') =>
  ({
    userId,
    awardKey,
    reason: finishedExamXpReason,
    amount: LearningXp.make(10),
    awardedAt: at(awardedAt),
    pathId: QualificationPathId.make('10000000-0000-7000-8000-000000000001'),
    examSessionId: ExamSessionId.make('90000000-0000-7000-8000-000000000001'),
  }) satisfies XpAward

const record = (...awards: Arr.NonEmptyReadonlyArray<XpAward>) =>
  XpLedgerRepository.use(xpLedgerRepository =>
    xpLedgerRepository.recordAwards(awards, at('2026-11-13T10:00:00.000Z')),
  ).pipe(Effect.map(Arr.map(({ awardKey }) => awardKey)))

const limited = (userId: UserId, awardKey: string, awardedAt: string, studyDay: string) =>
  XpLedgerRepository.use(xpLedgerRepository =>
    xpLedgerRepository.recordLimitedAward(
      award(userId, awardKey, awardedAt),
      { studyDay: at(studyDay), awards: DailyXpAwardLimit.make(2) },
      at(awardedAt),
    ),
  )

const addXp = (userId: UserId, total: number, reachedAt: string) =>
  XpLedgerRepository.use(xpLedgerRepository =>
    xpLedgerRepository.addPeriodXp(
      userId,
      [{ ...allTimeXpPeriod, total: LearningXp.make(total) }],
      at(reachedAt),
    ),
  )

const totalOf = (userId: UserId) =>
  XpLedgerRepository.use(xpLedgerRepository =>
    xpLedgerRepository.periodTotal(userId, allTimeXpPeriod),
  )

integration('the SQL XP ledger', shared => {
  shared.layer(onTestDatabase(Gamification.adapters))(it => {
    it.effect('records an award key once for each account', () =>
      Effect.gen(function* () {
        const learner = yield* newAccount
        const other = yield* newAccount

        expect(yield* record(award(learner, 'first'))).toEqual(['first'])
        expect(yield* record(award(learner, 'first'), award(learner, 'second'))).toEqual(['second'])
        expect(yield* record(award(other, 'first'))).toEqual(['first'])
      }),
    )

    it.effect('limits one account’s awards of a reason in one Warsaw day', () =>
      Effect.gen(function* () {
        const learner = yield* newAccount
        const other = yield* newAccount
        const day = '2026-11-12T23:00:00.000Z'
        const next = '2026-11-13T23:00:00.000Z'

        yield* record({ ...award(learner, 'quiz', day), reason: quizCheckXpReason })

        expect(yield* limited(learner, 'a', day, day)).toBe(true)
        expect(yield* limited(learner, 'a', day, day)).toBe(false)
        expect(yield* limited(learner, 'b', '2026-11-13T22:59:59.999Z', day)).toBe(true)
        expect(yield* limited(learner, 'c', '2026-11-13T12:00:00.000Z', day)).toBe(false)
        expect(yield* limited(learner, 'd', next, next)).toBe(true)
        expect(yield* limited(other, 'c', day, day)).toBe(true)
      }),
    )

    it.effect('adds up the XP of a period and keeps when it was last reached', () =>
      Effect.gen(function* () {
        const learner = yield* newAccount

        expect(yield* totalOf(learner)).toEqual(Option.none())

        yield* addXp(learner, 5, '2026-11-13T10:00:00.000Z')
        yield* XpLedgerRepository.use(xpLedgerRepository =>
          xpLedgerRepository.addPeriodXp(
            learner,
            [
              { kind: 'week', key: allTimeXpPeriod.key, total: LearningXp.make(100) },
              { kind: allTimeXpPeriod.kind, key: 'other', total: LearningXp.make(100) },
            ],
            at('2026-11-14T10:00:00.000Z'),
          ),
        )
        yield* addXp(learner, 7, '2026-11-12T10:00:00.000Z')

        expect(yield* totalOf(learner)).toEqual(
          Option.some({ total: 12, reachedAt: at('2026-11-13T10:00:00.000Z') }),
        )
      }),
    )

    it.effect('deletes the XP of one account only', () =>
      Effect.gen(function* () {
        const xpLedgerRepository = yield* XpLedgerRepository
        const leaving = yield* newAccount
        const staying = yield* newAccount

        for (const userId of [leaving, staying]) {
          yield* record(award(userId, 'kept'))
          yield* addXp(userId, 10, '2026-11-13T10:00:00.000Z')
        }

        yield* xpLedgerRepository.deleteAccount(leaving)

        expect(yield* totalOf(leaving)).toEqual(Option.none())
        expect(yield* record(award(leaving, 'kept'))).toEqual(['kept'])
        expect(Option.isSome(yield* totalOf(staying))).toBe(true)
        expect(
          yield* xpLedgerRepository.recordAwards(
            [award(staying, 'kept')],
            at('2026-11-13T10:00:00.000Z'),
          ),
        ).toEqual([])
      }),
    )

    it.effect('reads an account’s ledger and replaces only its period totals', () =>
      Effect.gen(function* () {
        const learner = yield* newAccount
        const other = yield* newAccount
        const xpLedgerRepository = yield* XpLedgerRepository

        yield* record(award(learner, 'first'))
        yield* record(award(other, 'first'))
        yield* addXp(learner, 5, '2026-11-13T10:00:00.000Z')
        yield* addXp(other, 7, '2026-11-13T10:00:00.000Z')

        expect(yield* xpLedgerRepository.userIds).toEqual(expect.arrayContaining([learner, other]))
        expect(yield* xpLedgerRepository.ledger(learner)).toEqual([
          {
            amount: 10,
            awardedAt: at('2026-11-13T10:00:00.000Z'),
            examSessionId: '90000000-0000-7000-8000-000000000001',
            recordedAt: at('2026-11-13T10:00:00.000Z'),
          },
        ])

        const week = {
          kind: 'week',
          key: '2026-11-09',
          total: LearningXp.make(10),
          reachedAt: at('2026-11-13T10:00:00.000Z'),
        } as const

        yield* xpLedgerRepository.replacePeriodStandings(learner, [week])

        expect(yield* xpLedgerRepository.periodStandings(learner)).toEqual([week])
        expect(yield* totalOf(other)).toMatchObject({ value: { total: 7 } })

        yield* xpLedgerRepository.replacePeriodStandings(learner, [])

        expect(yield* xpLedgerRepository.periodStandings(learner)).toEqual([])
        expect(yield* xpLedgerRepository.periodStandings(other)).toHaveLength(1)
      }),
    )
  })
})

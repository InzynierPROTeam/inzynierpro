import { expect } from '@effect/vitest'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { MockExamAttemptId } from '@inzpro/domain/modules/mock-exams/mock-exam-attempt'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, DateTime, Effect, Layer, Option } from 'effect'
import * as Identity from '~backend/modules/identity/layers.js'
import { LearningRoundNumber } from '~backend/modules/learning/public.js'
import * as Notifications from '~backend/modules/notifications/layers.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import { LearningRewards } from '../application/LearningRewards.js'
import {
  AnswerFact,
  LearningAchievement,
  type LearningActivity,
} from '../domain/LearningActivity.js'
import * as Gamification from '../layers.js'
import { activityOf, activityTime, writtenAnswer } from './Activity.js'

const modules = Gamification.services.pipe(
  Layer.provide(Notifications.services),
  Layer.provide(Identity.services),
  Layer.provideMerge(
    Layer.mergeAll(Gamification.adapters, Notifications.adapters, Identity.adapters),
  ),
)

const daysBefore = (days: number) => DateTime.subtract(activityTime, { days })

const studied = (
  userId: UserId,
  daysAgo: number,
  changes: Partial<LearningActivity> = {},
): LearningActivity =>
  activityOf({
    userId,
    pathId: QualificationPathId.make('10000000-0000-7000-8000-000000000001'),
    examSessionId: ExamSessionId.make('90000000-0000-7000-8000-000000000001'),
    occurredAt: daysBefore(daysAgo),
    answers: Arr.range(1, 5).map(question => writtenAnswer(question, daysBefore(daysAgo))),
    ...changes,
  })

const record = (activity: LearningActivity) =>
  LearningRewards.use(learningRewards => learningRewards.record(activity))

integration('learning rewards', shared => {
  shared.layer(onTestDatabase(modules))(it => {
    it.effect('keeps the XP, badges, streak and ranking of a week of study', () =>
      Effect.gen(function* () {
        const { userId, client } = yield* signedInVisitor

        for (const daysAgo of Arr.range(1, 6).toReversed()) {
          yield* record(studied(userId, daysAgo))
        }

        const session = studied(userId, 0, {
          achievements: [LearningAchievement.FinishedSession({ part: 'written', kind: 'study' })],
        })

        const reward = yield* record(session)

        expect(reward.earnedXp).toBe(15)
        expect(reward.rewards.badges.map(({ code }) => code)).toEqual([
          'first_written_session',
          'streak_7',
        ])
        expect(yield* record(session)).toMatchObject({ earnedXp: 0, rewards: { badges: [] } })

        const badgeXp = reward.rewards.badges.reduce((total, { xp }) => total + xp, 0)
        const total = 7 * 15 + badgeXp
        const learningXp = yield* client.LearningXp.GetLearningXp()
        const history = yield* client.LearningXp.GetXpHistory({ query: {} })

        expect(learningXp.total).toBe(total)
        expect(learningXp.badges.map(({ code }) => code)).toEqual([
          'first_written_session',
          'streak_7',
        ])
        expect(history.data.reduce((sum, { xp }) => sum + xp, 0)).toBe(total)
        expect(yield* client.Streak.GetStreak()).toMatchObject({
          currentStreak: 7,
          todayQualifies: true,
          bridgeCount: 1,
        })
        expect(
          (yield* client.Rankings.GetPeriodRanking({ params: { period: 'all_time' } })).viewer,
        ).toMatchObject({ userId, xp: total })
        expect((yield* client.Notifications.GetNotifications({ query: {} })).data).toHaveLength(2)
      }),
    )

    it.effect('rewards a completed round and fills the bridges', () =>
      Effect.gen(function* () {
        const { userId, client } = yield* signedInVisitor

        const reward = yield* record(
          studied(userId, 0, {
            completedRounds: [{ part: 'written', round: LearningRoundNumber.make(1) }],
          }),
        )

        expect(reward.rewards.roundReward).toMatchObject({ value: { xp: 1000 } })
        expect(reward.rewards.badges.map(({ code }) => code)).toEqual([
          'first_written_round',
          'xp_500',
          'xp_1000',
        ])
        expect(yield* client.Streak.GetStreak()).toMatchObject({ bridgeCount: 5 })
      }),
    )

    it.effect('leaves nothing behind when the caller’s transaction fails', () =>
      Effect.gen(function* () {
        const transaction = yield* Transaction
        const { userId, client } = yield* signedInVisitor

        const failed = yield* transaction
          .run(
            record(
              studied(userId, 0, { achievements: [LearningAchievement.CompletedTopic()] }),
            ).pipe(Effect.andThen(Effect.fail('the caller failed' as const))),
          )
          .pipe(Effect.flip)

        expect(failed).toBe('the caller failed')
        expect(yield* client.LearningXp.GetLearningXp()).toEqual({ total: 0, badges: [] })
        expect(yield* client.Streak.GetStreak()).toMatchObject({ todayAnswerCount: 0 })
        expect((yield* client.Notifications.GetNotifications({ query: {} })).data).toEqual([])
      }),
    )

    it.effect('lets an exam passed on the return day cover the gap, and a failed one not', () =>
      Effect.gen(function* () {
        const { userId, client } = yield* signedInVisitor

        const exam = (passed: boolean) =>
          Option.some({
            attemptId: MockExamAttemptId.make(
              `0190a000-0000-7000-8000-00000000000${passed ? 1 : 2}`,
            ),
            passed,
          })

        yield* record(studied(userId, 3))
        yield* record(studied(userId, 2))
        yield* record(studied(userId, 0, { answers: [], finishedExam: exam(false) }))

        expect(yield* client.Streak.GetStreak()).toMatchObject({
          currentStreak: 0,
          longestStreak: 2,
          bridgeCount: 0,
        })

        yield* record(studied(userId, 0, { finishedExam: exam(true) }))

        expect(yield* client.Streak.GetStreak()).toMatchObject({
          currentStreak: 3,
          longestStreak: 3,
          bridgeCount: 0,
          todayQualifies: true,
        })
      }),
    )

    it.effect('earns one bridge for two exams passed on one day', () =>
      Effect.gen(function* () {
        const { userId, client } = yield* signedInVisitor

        for (const attempt of [4, 5]) {
          yield* record(
            studied(userId, 0, {
              answers: [],
              finishedExam: Option.some({
                attemptId: MockExamAttemptId.make(`0190a000-0000-7000-8000-00000000000${attempt}`),
                passed: true,
              }),
            }),
          )
        }

        expect(yield* client.Streak.GetStreak()).toMatchObject({ bridgeCount: 1 })
      }),
    )

    it.effect('counts both days of an exam answered on each side of Warsaw midnight', () =>
      Effect.gen(function* () {
        const { userId, client } = yield* signedInVisitor

        const answeredAt = (iso: string, firstQuestion: number) =>
          Arr.range(firstQuestion, firstQuestion + 4).map(question => {
            const { questionId, isCorrect } = writtenAnswer(question)

            return AnswerFact.ExamAnswer({
              questionId,
              isCorrect,
              answeredAt: DateTime.makeUnsafe(iso),
            })
          })

        yield* record(
          studied(userId, 0, {
            answers: [
              ...answeredAt('2026-11-12T22:30:00.000Z', 1),
              ...answeredAt('2026-11-12T23:30:00.000Z', 6),
            ],
            finishedExam: Option.some({
              attemptId: MockExamAttemptId.make('0190a000-0000-7000-8000-000000000003'),
              passed: false,
            }),
          }),
        )

        expect(yield* client.Streak.GetStreak()).toMatchObject({
          currentStreak: 2,
          todayAnswerCount: 5,
          todayQualifies: true,
        })
      }),
    )

    it.effect('dates a badge and its notification with the time of the activity', () =>
      Effect.gen(function* () {
        const { userId, client } = yield* signedInVisitor

        yield* record(studied(userId, 3, { achievements: [LearningAchievement.CompletedTopic()] }))

        const at = DateTime.formatIso(daysBefore(3))

        expect((yield* client.LearningXp.GetLearningXp()).badges).toEqual([
          { code: 'first_completed_topic', earnedAt: at },
        ])
        expect((yield* client.Notifications.GetNotifications({ query: {} })).data).toMatchObject([
          { createdAt: at },
        ])
      }),
    )
  })
})

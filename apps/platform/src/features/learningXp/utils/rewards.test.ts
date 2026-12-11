import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { expect, test } from 'vitest'

import { earnedXpOf, learningRewardToasts, withEarnedXp } from './rewards'

test('a round reward and each new badge get their own toast', () => {
  expect(
    learningRewardToasts({
      roundReward: { part: 'oral', xp: LearningXp.make(1000) },
      badges: [
        { code: 'first_oral_round', xp: LearningXp.make(100) },
        { code: 'xp_1000', xp: LearningXp.make(100) },
      ],
    }),
  ).toEqual([
    { type: 'success', title: 'Cały materiał ustny za Tobą!', description: '+1000 cegiełek' },
    {
      type: 'success',
      title: 'Nowa odznaka: Pierwsze przejście materiału ustnego',
      description: '+100 cegiełek',
    },
    { type: 'success', title: 'Nowa odznaka: 1000 cegiełek', description: '+100 cegiełek' },
  ])
})

test('a response without rewards shows nothing', () => {
  expect(learningRewardToasts({ roundReward: null, badges: [] })).toEqual([])
})

test('the XP earned by a learning action adds the answer, round and badge awards', () => {
  expect(
    earnedXpOf({
      awardedXp: LearningXp.make(3),
      rewards: {
        roundReward: { part: 'written', xp: LearningXp.make(1000) },
        badges: [{ code: 'first_written_round', xp: LearningXp.make(100) }],
      },
    }),
  ).toBe(1103)
  expect(earnedXpOf({ rewards: { roundReward: null, badges: [] } })).toBe(0)
})

test('earned XP raises the cached total and appends only newly earned badges', () => {
  const earnedAt = UtcIsoDateTime.make('2026-12-08T10:00:00.000Z')

  expect(
    withEarnedXp(
      {
        total: LearningXp.make(898),
        badges: [{ code: 'streak_7', earnedAt: UtcIsoDateTime.make('2026-12-01T10:00:00.000Z') }],
      },
      {
        awardedXp: LearningXp.make(2),
        rewards: {
          roundReward: null,
          badges: [
            { code: 'streak_7', xp: LearningXp.make(100) },
            { code: 'xp_1000', xp: LearningXp.make(100) },
          ],
        },
      },
      earnedAt,
    ),
  ).toEqual({
    total: 1100,
    badges: [
      { code: 'streak_7', earnedAt: '2026-12-01T10:00:00.000Z' },
      { code: 'xp_1000', earnedAt },
    ],
  })
})

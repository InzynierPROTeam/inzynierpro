import { describe, expect, it } from '@effect/vitest'
import {
  LearningXpResponse,
  XpHistoryEntry,
} from '@inzpro/api-contracts/modules/learning-xp/responses'
import { Ranking } from '@inzpro/api-contracts/modules/rankings/responses'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { XpAwardCount } from '@inzpro/domain/modules/learning-xp/xp-reason'
import { RankingPosition } from '@inzpro/domain/modules/rankings/ranking'
import { DateTime, Option, Schema } from 'effect'

import * as GamificationResponseMapper from './GamificationResponseMapper.js'

const at = DateTime.makeUnsafe('2026-11-13T12:00:00.000Z')
const instant = '2026-11-13T12:00:00.000Z'

const entry = {
  position: RankingPosition.make(1),
  userId: UserId.make('0190a000-0000-7000-8000-000000000001'),
  name: 'Learner',
  image: Option.none<string>(),
  privateProfile: true,
  profileVisible: false,
  xp: LearningXp.make(5),
}

const { privateProfile: _privateProfile, ...shown } = entry

const checked = <T, E>(schema: Schema.Codec<T, E>, response: T) => {
  Schema.encodeSync(Schema.toCodecJson(schema))(response)

  return response
}

describe('GamificationResponseMapper', () => {
  it('maps the total and the badges with the time they were earned', () => {
    const response = GamificationResponseMapper.toLearningXpResponse({
      total: LearningXp.make(12),
      badges: [{ code: 'streak_7', earnedAt: at }],
    })

    expect(checked(LearningXpResponse, response)).toEqual({
      total: 12,
      badges: [{ code: 'streak_7', earnedAt: instant }],
    })
  })

  it.each([
    [Option.none(), null],
    [Option.some('streak_7' as const), 'streak_7'],
  ])('maps a history entry with badge %o', (badgeCode, expected) => {
    const response = GamificationResponseMapper.toXpHistoryEntryResponse({
      reason: 'badge',
      badgeCode,
      xp: LearningXp.make(3),
      awardCount: XpAwardCount.make(1),
      lastAwardedAt: at,
    })

    expect(checked(XpHistoryEntry, response)).toEqual({
      reason: 'badge',
      badgeCode: expected,
      xp: 3,
      awardCount: 1,
      lastAwardedAt: instant,
    })
  })

  it('maps a ranking without telling whose profile is private', () => {
    const empty = GamificationResponseMapper.toRankingResponse({
      entries: [],
      viewer: Option.none(),
    })

    const full = GamificationResponseMapper.toRankingResponse({
      entries: [entry],
      viewer: Option.some({ ...entry, image: Option.some('https://example.com/a.png') }),
    })

    expect(checked(Ranking, empty)).toEqual({ entries: [], viewer: null })
    expect(checked(Ranking, full)).toStrictEqual({
      entries: [{ ...shown, image: null }],
      viewer: { ...shown, image: 'https://example.com/a.png' },
    })
  })
})

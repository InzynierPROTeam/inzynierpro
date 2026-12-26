import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { LearningXp } from '@inzpro/domain/modules/learning-xp/learning-xp'
import { RankingPosition } from '@inzpro/domain/modules/rankings/ranking'
import { DateTime, Effect, Layer, Option } from 'effect'
import { TestClock } from 'effect/testing'

import type { RankedUser } from '../domain/Ranking.js'
import { RankingScope } from '../domain/RankingPolicy.js'
import type { XpPeriod } from '../domain/XpAward.js'
import * as GetRankingQuery from './GetRankingQuery.js'
import { RankingReader } from './ports/RankingReader.js'

const viewerId = UserId.make('0190a000-0000-7000-8000-000000000001')

const ranked = (position: number, userId: UserId, privateProfile: boolean): RankedUser => ({
  position: RankingPosition.make(position),
  userId,
  name: `Learner ${position}`,
  image: Option.none(),
  privateProfile,
  xp: LearningXp.make(10),
})

const other = (position: number) =>
  UserId.make(`0190a000-0000-7000-8000-00000000000${position + 1}`)

describe('GetRankingQuery', () => {
  it.effect('links public profiles and the viewer’s own, ranked in the period asked for', () => {
    const periods: Array<XpPeriod> = []
    const own = ranked(3, viewerId, true)

    return Effect.gen(function* () {
      yield* TestClock.setTime(
        DateTime.toEpochMillis(DateTime.makeUnsafe('2026-11-13T12:00:00.000Z')),
      )

      const ranking = yield* GetRankingQuery.execute({
        userId: viewerId,
        scope: RankingScope.Period({ period: 'this_week' }),
      })

      expect(periods).toEqual([{ kind: 'week', key: '2026-11-09' }])
      expect(ranking.entries.map(({ profileVisible }) => profileVisible)).toEqual([
        true,
        false,
        true,
      ])
      expect(ranking.viewer).toEqual(Option.some({ ...own, profileVisible: true }))
    }).pipe(
      Effect.provide(
        Layer.mock(RankingReader, {
          standings: period =>
            Effect.sync(() => {
              periods.push(period)

              return {
                top: [ranked(1, other(1), false), ranked(2, other(2), true), own],
                viewer: Option.some(own),
              }
            }),
        }),
      ),
    )
  })
})

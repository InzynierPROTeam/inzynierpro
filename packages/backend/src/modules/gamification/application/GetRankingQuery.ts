import type { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect, Option } from 'effect'
import { canViewProfile } from '~backend/modules/identity/public.js'

import type { RankedUser, Ranking } from '../domain/Ranking.js'
import * as RankingPolicy from '../domain/RankingPolicy.js'
import type { RankingScope } from '../domain/RankingPolicy.js'
import { RankingReader } from './ports/RankingReader.js'

type Input = { readonly userId: UserId; readonly scope: RankingScope }

export const execute = Effect.fn('Gamification.GetRankingQuery.execute')(function* ({
  userId,
  scope,
}: Input) {
  const rankingReader = yield* RankingReader
  const period = RankingPolicy.rankingXpPeriod(scope, yield* DateTime.now)
  const { top, viewer } = yield* rankingReader.standings(period, userId)

  const visibleToViewer = (ranked: RankedUser) => ({
    ...ranked,
    profileVisible: canViewProfile(userId, ranked),
  })

  return {
    entries: top.map(visibleToViewer),
    viewer: Option.map(viewer, visibleToViewer),
  } satisfies Ranking
})

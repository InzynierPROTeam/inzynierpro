import {
  examSessionRankingQueryOptions,
  periodRankingQueryOptions,
} from '@inzpro/queries/modules/rankings/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~platform/config/app'
import { RankingPage } from '~platform/features/ranking/RankingPage'
import { rankingPeriodOf } from '~platform/features/ranking/utils'
import {
  defaultRankingPeriodOption,
  examSessionOption,
  RankingSearch,
} from '~platform/features/ranking/validation'
import { apiHttpClient } from '~platform/lib/api-client'

export const Route = createFileRoute('/(app)/_authenticated/_onboarded/ranking')({
  validateSearch: Schema.toStandardSchemaV1(RankingSearch),
  loaderDeps: ({ search }) => ({ okres: search.okres ?? defaultRankingPeriodOption }),
  loader: ({ context: { queryClient, session, selectedPath }, deps: { okres } }) => {
    const ranking =
      okres === examSessionOption
        ? queryClient.query(
            examSessionRankingQueryOptions(apiHttpClient, session.user.id, {
              params: { examSessionId: selectedPath.goal.examSessionId },
            }),
          )
        : queryClient.query(
            periodRankingQueryOptions(apiHttpClient, session.user.id, {
              params: { period: rankingPeriodOf[okres] },
            }),
          )

    void ranking.catch(constVoid)
  },
  staticData: { backLabel: 'Ranking' },
  component: RankingPage,
  head: () => ({
    meta: seo({ title: 'Ranking' }),
  }),
})

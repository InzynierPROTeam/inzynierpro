import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { rankingRouteApi } from '../utils'
import { defaultRankingPeriodOption, examSessionOption } from '../validation'
import { RankingList } from './RankingList'
import { RankingPeriodSwitcher } from './RankingPeriodSwitcher'
import { RankingViewerSummary } from './RankingViewerSummary'

export const RankingSection = () => {
  const {
    selectedPath: { goal },
  } = onboardedRouteApi.useRouteContext()

  const { okres = defaultRankingPeriodOption } = rankingRouteApi.useSearch()

  return (
    <section className="app-layout-section @container gap-8">
      <div className="flex flex-col gap-6">
        <SectionHeader>
          <SectionHeaderContent>
            <SectionHeaderTitle render={<h1 />}>Ranking</SectionHeaderTitle>
            <SectionHeaderDescription>
              {okres === examSessionOption
                ? `Punkty za naukę osób przygotowujących się do sesji: ${goal.sessionName}.`
                : 'Punkty za naukę zdobyte w wybranym okresie.'}
            </SectionHeaderDescription>
          </SectionHeaderContent>
        </SectionHeader>
        <RankingPeriodSwitcher />
      </div>
      <div className="flex flex-col gap-4">
        <RankingViewerSummary />
        <RankingList />
      </div>
    </section>
  )
}

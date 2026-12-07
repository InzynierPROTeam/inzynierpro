import { oralExamAccess, writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { hasExamAccess } from '@inzpro/utils/exam-access'
import { BackLink } from '~platform/components/BackLink'
import { onboardedRouteApi } from '~platform/features/onboarding/utils/route-api'

import { OralDailyPlanCard } from './OralDailyPlanCard'
import { WrittenDailyPlanCard } from './WrittenDailyPlanCard'

export const DailyGoalSection = () => {
  const { selectedPath } = onboardedRouteApi.useRouteContext()

  return (
    <section
      aria-labelledby="daily-goal-title"
      className="app-layout-section @container gap-8"
    >
      <div className="flex flex-col gap-3">
        <BackLink fallback={{ to: '/start' }} />
        <SectionHeader>
          <SectionHeaderContent>
            <SectionHeaderTitle
              id="daily-goal-title"
              render={<h1 />}
            >
              Cel dzienny
            </SectionHeaderTitle>
            <SectionHeaderDescription>
              Tyle pytań zaplanowaliśmy na dziś, żeby przerobić cały materiał przed egzaminem.
            </SectionHeaderDescription>
          </SectionHeaderContent>
        </SectionHeader>
      </div>
      {hasExamAccess(selectedPath.accessScope, writtenExamAccess) && <WrittenDailyPlanCard />}
      {hasExamAccess(selectedPath.accessScope, oralExamAccess) && <OralDailyPlanCard />}
    </section>
  )
}

import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~platform/components/BackLink'

import { DailyPlanTile } from './DailyPlanTile'

export const DailyGoalSection = () => (
  <section className="app-layout-section @container gap-8">
    <div className="flex flex-col gap-3">
      <BackLink fallback={{ to: '/start' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>Cel dzienny</SectionHeaderTitle>
          <SectionHeaderDescription>
            Tyle pytań zaplanowaliśmy na dziś, żeby przerobić cały materiał przed egzaminem.
          </SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
    </div>
    <DailyPlanTile />
  </section>
)

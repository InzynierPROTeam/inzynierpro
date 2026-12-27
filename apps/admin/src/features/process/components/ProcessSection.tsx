import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~admin/components/BackLink'
import { ManagedChambersData } from '~admin/features/chambers/components/ManagedChambersData'
import { m } from '~admin/paraglide/messages.js'

import { processRouteApi } from '../utils'
import { ChecklistSection } from './ChecklistSection'
import { StageDatesSection } from './StageDatesSection'
import { StagesSection } from './StagesSection'

export const ProcessSection = () => {
  const { generalChamberId } = processRouteApi.useParams()

  return (
    <section className="app-layout-section max-w-3xl gap-6">
      <BackLink fallback={{ to: '/chambers' }} />
      <ManagedChambersData>
        {({ generalChambers }) => (
          <SectionHeader>
            <SectionHeaderContent>
              <SectionHeaderTitle render={<h1 />}>{m['process.title']()}</SectionHeaderTitle>
              <SectionHeaderDescription>
                {generalChambers.find(({ id }) => id === generalChamberId)?.shortName}
              </SectionHeaderDescription>
            </SectionHeaderContent>
          </SectionHeader>
        )}
      </ManagedChambersData>
      <StagesSection />
      <StageDatesSection />
      <ChecklistSection />
    </section>
  )
}

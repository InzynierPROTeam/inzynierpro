import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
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
      <BackLink fallback={{ to: '/chamber-process' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['process.title']()}</SectionHeaderTitle>
          <ManagedChambersData fallback={<Skeleton className="h-6 w-24" />}>
            {({ generalChambers }) => (
              <SectionHeaderDescription>
                {generalChambers.find(({ id }) => id === generalChamberId)?.shortName}
              </SectionHeaderDescription>
            )}
          </ManagedChambersData>
        </SectionHeaderContent>
      </SectionHeader>
      <StagesSection />
      <StageDatesSection />
      <ChecklistSection />
    </section>
  )
}

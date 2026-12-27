import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { ManagedCatalogue } from './ManagedCatalogue'
import { NewSpecializationForm } from './NewSpecializationForm'

export const NewSpecializationSection = () => (
  <section className="app-layout-section gap-6">
    <BackLink fallback={{ to: '/specializations' }} />
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>
          {m['pathCatalogue.addSpecialization']()}
        </SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <ManagedCatalogue>
      {catalogue => <NewSpecializationForm chambers={catalogue.chambers} />}
    </ManagedCatalogue>
  </section>
)

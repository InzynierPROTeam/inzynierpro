import { specializationCodes } from '@inzpro/domain/modules/qualification-paths/specialization'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { FreeCodes } from './FreeCodes'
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
      {catalogue => (
        <FreeCodes
          codes={specializationCodes}
          taken={catalogue.specializations}
        >
          {codes => (
            <NewSpecializationForm
              codes={codes}
              chambers={catalogue.chambers}
            />
          )}
        </FreeCodes>
      )}
    </ManagedCatalogue>
  </section>
)

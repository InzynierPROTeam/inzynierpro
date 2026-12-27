import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { ManagedChambersData } from './ManagedChambersData'
import { NewChamberForm } from './NewChamberForm'

export const NewChamberSection = () => (
  <section className="app-layout-section gap-6">
    <BackLink fallback={{ to: '/chambers' }} />
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['chambers.add']()}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <ManagedChambersData>
      {chambers => <NewChamberForm districtChambers={chambers.districtChambers} />}
    </ManagedChambersData>
  </section>
)

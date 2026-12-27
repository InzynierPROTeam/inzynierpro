import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { m } from '~admin/paraglide/messages.js'

import { SpecializationsTable } from './SpecializationsTable'

export const SpecializationsSection = () => (
  <section className="app-layout-section gap-6">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>
          {m['pathCatalogue.specializations']()}
        </SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <SpecializationsTable />
  </section>
)

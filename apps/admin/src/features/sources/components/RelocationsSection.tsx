import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { m } from '~admin/paraglide/messages.js'

import { RelocationsTable } from './RelocationsTable'

export const RelocationsSection = () => (
  <section className="app-layout-section gap-6">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle>{m['sources.relocations']()}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <RelocationsTable />
  </section>
)

import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { m } from '~admin/paraglide/messages.js'

import { AccessHistoryTable } from './AccessHistoryTable'

export const AccessHistorySection = () => (
  <section className="app-layout-section gap-4">
    <SectionHeader size="sm">
      <SectionHeaderContent>
        <SectionHeaderTitle>{m['accessHistory.title']()}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <AccessHistoryTable />
  </section>
)

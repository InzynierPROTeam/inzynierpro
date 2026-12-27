import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { m } from '~admin/paraglide/messages.js'

import { ScopesTable } from './ScopesTable'

export const ScopesSection = () => (
  <section className="app-layout-section gap-6">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['pathCatalogue.scopes']()}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <ScopesTable />
  </section>
)

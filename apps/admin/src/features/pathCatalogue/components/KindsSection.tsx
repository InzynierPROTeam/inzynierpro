import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { m } from '~admin/paraglide/messages.js'

import { KindsTable } from './KindsTable'

export const KindsSection = () => (
  <section className="app-layout-section gap-6">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['pathCatalogue.kinds']()}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <KindsTable />
  </section>
)

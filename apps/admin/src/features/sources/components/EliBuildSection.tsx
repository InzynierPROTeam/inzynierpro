import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { EliBuildStatus } from './EliBuildStatus'

export const EliBuildSection = () => (
  <section className="app-layout-section gap-6">
    <BackLink fallback={{ to: '/sources' }} />
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['sources.addEli']()}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <EliBuildStatus />
  </section>
)

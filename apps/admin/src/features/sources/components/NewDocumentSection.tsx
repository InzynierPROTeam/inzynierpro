import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { NewDocumentForm } from './NewDocumentForm'

export const NewDocumentSection = () => (
  <section className="app-layout-section gap-6">
    <BackLink fallback={{ to: '/sources' }} />
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['sources.add']()}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <NewDocumentForm />
  </section>
)

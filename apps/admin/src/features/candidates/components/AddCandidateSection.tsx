import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { AddCandidateForm } from './AddCandidateForm'

export const AddCandidateSection = () => (
  <section className="app-layout-section gap-5">
    <BackLink fallback={{ to: '/candidates' }} />
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['candidates.add']()}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <AddCandidateForm />
  </section>
)

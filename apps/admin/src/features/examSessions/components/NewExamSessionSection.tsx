import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~admin/components/BackLink'
import { ManagedChambersData } from '~admin/features/chambers/components/ManagedChambersData'
import { m } from '~admin/paraglide/messages.js'

import { NewExamSessionForm } from './NewExamSessionForm'

export const NewExamSessionSection = () => (
  <section className="app-layout-section gap-6">
    <BackLink fallback={{ to: '/exam-sessions' }} />
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['examSessions.add']()}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <ManagedChambersData>
      {chambers => <NewExamSessionForm generalChambers={chambers.generalChambers} />}
    </ManagedChambersData>
  </section>
)

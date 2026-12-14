import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~admin/components/BackLink'
import { CandidateSource } from '~admin/features/content/components/CandidateSource'
import { newOralQuestionRoute } from '~admin/features/oralContent/utils/routes'
import { m } from '~admin/paraglide/messages.js'

import { NewOralQuestionForm } from './NewOralQuestionForm'

export const NewOralQuestionSection = () => (
  <section className="app-layout-section gap-6">
    <BackLink fallback={{ to: '/content/oral-questions' }} />
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>{m['oralContent.addTitle']()}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <CandidateSource search={newOralQuestionRoute.useSearch()}>
      {candidate => <NewOralQuestionForm candidate={candidate} />}
    </CandidateSource>
  </section>
)

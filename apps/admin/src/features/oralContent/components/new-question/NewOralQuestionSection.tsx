import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~admin/components/BackLink'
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
    <NewOralQuestionForm />
  </section>
)

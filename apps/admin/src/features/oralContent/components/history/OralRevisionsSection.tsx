import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { m } from '~admin/paraglide/messages.js'

import { OralQuestionBoundary } from '../OralQuestionBoundary'
import { OralRevisionsContent, OralRevisionsSkeleton } from './OralRevisionsContent'

export const OralRevisionsSection = () => (
  <section
    aria-labelledby="oral-question-history"
    className="app-layout-section gap-4 has-[>header:only-child]:hidden"
  >
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle id="oral-question-history">{m['content.history']()}</SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <OralQuestionBoundary fallback={<OralRevisionsSkeleton />}>
      <OralRevisionsContent />
    </OralQuestionBoundary>
  </section>
)

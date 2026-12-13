import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { m } from '~admin/paraglide/messages.js'

import { OralQuestionBoundary } from '../OralQuestionBoundary'
import { OralWorkItemsContent, OralWorkItemsSkeleton } from './OralWorkItemsContent'

export const OralWorkItemsSection = () => (
  <section
    aria-labelledby="oral-question-work-items"
    className="app-layout-section gap-4 has-[>header:only-child]:hidden"
  >
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle id="oral-question-work-items">
          {m['content.workItems']()}
        </SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <OralQuestionBoundary fallback={<OralWorkItemsSkeleton />}>
      <OralWorkItemsContent />
    </OralQuestionBoundary>
  </section>
)

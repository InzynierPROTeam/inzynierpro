import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { m } from '~admin/paraglide/messages.js'

import { OralQuestionBoundary } from '../OralQuestionBoundary'
import { OralPathsContent } from './OralPathsContent'
import { OralPathsSkeleton } from './OralPathsForm'

export const OralPathsSection = () => (
  <section
    aria-labelledby="oral-question-paths"
    className="app-layout-section gap-4 has-[>header:only-child]:hidden"
  >
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle id="oral-question-paths">
          {m['content.pathAssignment']()}
        </SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <OralQuestionBoundary fallback={<OralPathsSkeleton />}>
      <OralPathsContent />
    </OralQuestionBoundary>
  </section>
)

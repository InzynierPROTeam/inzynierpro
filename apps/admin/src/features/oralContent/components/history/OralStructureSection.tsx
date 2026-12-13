import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { m } from '~admin/paraglide/messages.js'

import { OralQuestionBoundary } from '../OralQuestionBoundary'
import { OralStructureContent, OralStructureSkeleton } from './OralStructureContent'

export const OralStructureSection = () => (
  <section
    aria-labelledby="oral-question-structure"
    className="app-layout-section gap-4 has-[>header:only-child]:hidden"
  >
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle id="oral-question-structure">
          {m['oralContent.structureHistory']()}
        </SectionHeaderTitle>
      </SectionHeaderContent>
    </SectionHeader>
    <OralQuestionBoundary fallback={<OralStructureSkeleton />}>
      <OralStructureContent />
    </OralQuestionBoundary>
  </section>
)

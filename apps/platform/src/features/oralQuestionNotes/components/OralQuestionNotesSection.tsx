import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~platform/components/BackLink'

import { OralQuestionNoteList } from './OralQuestionNoteList'

export const OralQuestionNotesSection = () => (
  <section className="app-layout-section @container gap-8">
    <div className="flex flex-col gap-3">
      <BackLink fallback={{ to: '/ustny' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>Notatki</SectionHeaderTitle>
          <SectionHeaderDescription>
            Twoje prywatne notatki do pytań ustnych z tej ścieżki.
          </SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
    </div>
    <OralQuestionNoteList />
  </section>
)

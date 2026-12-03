import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~platform/components/BackLink'

import { QuestionNoteList } from './QuestionNoteList'

export const QuestionNotesSection = () => (
  <section className="app-layout-section @container gap-8">
    <BackLink fallback={{ to: '/nauka' }} />
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>Notatki</SectionHeaderTitle>
        <SectionHeaderDescription>
          Twoje prywatne notatki do pytań pisemnych z tej ścieżki.
        </SectionHeaderDescription>
      </SectionHeaderContent>
    </SectionHeader>
    <QuestionNoteList />
  </section>
)

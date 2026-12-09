import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'

import { ExamSessionCard } from './ExamSessionCard'

export const ExamDatesSection = () => (
  <section
    aria-labelledby="exam-dates-title"
    className="app-layout-section gap-8"
  >
    <SectionHeader size="sm">
      <SectionHeaderContent>
        <SectionHeaderTitle
          id="exam-dates-title"
          render={<h2 />}
        >
          Egzaminy w sesji
        </SectionHeaderTitle>
        <SectionHeaderDescription>
          Terminy i miejsce Twoich egzaminów w sesji, do której się przygotowujesz.
        </SectionHeaderDescription>
      </SectionHeaderContent>
    </SectionHeader>
    <ExamSessionCard />
  </section>
)

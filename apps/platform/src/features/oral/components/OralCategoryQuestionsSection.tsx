import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'

import { OralCategoryQuestionList } from './OralCategoryQuestionList'

export const OralCategoryQuestionsSection = () => (
  <section
    aria-labelledby="oral-category-questions-title"
    className="app-layout-section @container gap-6"
  >
    <SectionHeader size="sm">
      <SectionHeaderContent>
        <SectionHeaderTitle
          id="oral-category-questions-title"
          render={<h2 />}
        >
          Pytania z kategorii
        </SectionHeaderTitle>
        <SectionHeaderDescription>
          Wszystkie pytania z tej kategorii. Otwórz pytanie, aby zobaczyć jego szczegóły.
        </SectionHeaderDescription>
      </SectionHeaderContent>
    </SectionHeader>
    <OralCategoryQuestionList />
  </section>
)

import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'

import { CategoryQuestionList } from './CategoryQuestionList'

export const CategoryQuestionsSection = () => (
  <section
    aria-labelledby="category-questions-title"
    className="app-layout-section @container gap-6"
  >
    <SectionHeader size="sm">
      <SectionHeaderContent>
        <SectionHeaderTitle
          id="category-questions-title"
          render={<h2 />}
        >
          Pytania z kategorii
        </SectionHeaderTitle>
        <SectionHeaderDescription>
          Wszystkie pytania z tej kategorii. Otwórz pytanie, aby zobaczyć jego szczegóły.
        </SectionHeaderDescription>
      </SectionHeaderContent>
    </SectionHeader>
    <CategoryQuestionList />
  </section>
)

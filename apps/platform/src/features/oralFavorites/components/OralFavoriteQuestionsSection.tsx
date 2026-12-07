import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'

import { OralFavoriteQuestionList } from './OralFavoriteQuestionList'

export const OralFavoriteQuestionsSection = () => (
  <section
    aria-labelledby="oral-favorite-questions-title"
    className="app-layout-section @container gap-6"
  >
    <SectionHeader size="sm">
      <SectionHeaderContent>
        <SectionHeaderTitle
          id="oral-favorite-questions-title"
          render={<h2 />}
        >
          Lista ulubionych
        </SectionHeaderTitle>
        <SectionHeaderDescription>
          Wszystkie pytania oznaczone gwiazdką, od ostatnio dodanych. Otwórz pytanie, aby zobaczyć
          jego szczegóły.
        </SectionHeaderDescription>
      </SectionHeaderContent>
    </SectionHeader>
    <OralFavoriteQuestionList />
  </section>
)

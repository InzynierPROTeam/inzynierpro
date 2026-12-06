import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'

import { FavoriteQuestionList } from './FavoriteQuestionList'

export const FavoriteQuestionsSection = () => (
  <section
    aria-labelledby="favorite-questions-title"
    className="app-layout-section @container gap-6"
  >
    <SectionHeader size="sm">
      <SectionHeaderContent>
        <SectionHeaderTitle
          id="favorite-questions-title"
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
    <FavoriteQuestionList />
  </section>
)

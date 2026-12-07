import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { FavoriteQuestionList } from '~platform/features/favorites/components/FavoriteQuestionList'

import { categoryFavoritesRouteApi } from '../utils'

export const CategoryFavoriteQuestionsSection = () => {
  const { id } = categoryFavoritesRouteApi.useParams()

  return (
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
            Pytania z tej kategorii oznaczone gwiazdką, od ostatnio dodanych. Otwórz pytanie, aby
            zobaczyć jego szczegóły.
          </SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
      <FavoriteQuestionList documentId={id} />
    </section>
  )
}

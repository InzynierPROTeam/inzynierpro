import { FavoriteQuestionList } from '~platform/features/favorites/components/FavoriteQuestionList'

import { categoryFavoritesRouteApi } from '../utils'

export const CategoryFavoriteQuestionsSection = () => {
  const { id } = categoryFavoritesRouteApi.useParams()

  return (
    <section
      aria-labelledby="favorite-questions-title"
      className="app-layout-section @container gap-6"
    >
      <h2
        id="favorite-questions-title"
        className="text-xl font-semibold"
      >
        Lista ulubionych
      </h2>
      <FavoriteQuestionList documentId={id} />
    </section>
  )
}

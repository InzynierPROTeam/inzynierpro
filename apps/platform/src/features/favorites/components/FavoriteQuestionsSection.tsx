import { FavoriteQuestionList } from './FavoriteQuestionList'

export const FavoriteQuestionsSection = () => (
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
    <FavoriteQuestionList />
  </section>
)

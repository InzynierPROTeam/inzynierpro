import { OralFavoriteQuestionList } from './OralFavoriteQuestionList'

export const OralFavoriteQuestionsSection = () => (
  <section
    aria-labelledby="oral-favorite-questions-title"
    className="app-layout-section @container gap-6"
  >
    <h2
      id="oral-favorite-questions-title"
      className="text-xl font-semibold"
    >
      Lista ulubionych
    </h2>
    <OralFavoriteQuestionList />
  </section>
)

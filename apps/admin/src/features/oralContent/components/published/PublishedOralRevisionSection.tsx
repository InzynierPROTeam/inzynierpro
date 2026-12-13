import { OralQuestionBoundary } from '../OralQuestionBoundary'
import { PublishedOralContent } from './PublishedOralContent'

export const PublishedOralRevisionSection = () => (
  <section
    aria-labelledby="oral-question-published"
    className="app-layout-section gap-4 empty:hidden"
  >
    <OralQuestionBoundary fallback={null}>
      <PublishedOralContent />
    </OralQuestionBoundary>
  </section>
)

import { OralQuestionBoundary } from '../OralQuestionBoundary'
import { OralDraftContent } from './OralDraftContent'

export const OralDraftSection = () => (
  <section
    aria-labelledby="oral-question-draft"
    className="app-layout-section gap-4 empty:hidden"
  >
    <OralQuestionBoundary fallback={null}>
      <OralDraftContent />
    </OralQuestionBoundary>
  </section>
)

import { OralQuestionBoundary } from '../OralQuestionBoundary'
import { OralComparison } from './OralComparison'

export const OralComparisonSection = () => (
  <section className="app-layout-section empty:hidden">
    <OralQuestionBoundary fallback={null}>
      <OralComparison />
    </OralQuestionBoundary>
  </section>
)

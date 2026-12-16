import { DetailsSection } from './components/DetailsSection'
import { HistorySection } from './components/HistorySection'
import { RedactionsSection } from './components/RedactionsSection'
import { SourcesSection } from './components/SourcesSection'
import { TargetsSection } from './components/TargetsSection'
import { WorkEditionReviewSection } from './components/WorkEditionReviewSection'

export const DetailsPage = () => (
  <>
    <DetailsSection />
    <WorkEditionReviewSection />
    <TargetsSection />
    <SourcesSection />
    <RedactionsSection />
    <HistorySection />
  </>
)

import { DetailsSection } from './components/DetailsSection'
import { HistorySection } from './components/HistorySection'
import { RedactionsSection } from './components/RedactionsSection'
import { SourcesSection } from './components/SourcesSection'
import { TargetsSection } from './components/TargetsSection'

export const DetailsPage = () => (
  <>
    <DetailsSection />
    <TargetsSection />
    <SourcesSection />
    <RedactionsSection />
    <HistorySection />
  </>
)

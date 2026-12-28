import { ChamberDataCheckSection } from './components/ChamberDataCheckSection'
import { ChamberUpdateSection } from './components/ChamberUpdateSection'
import { DetailsSection } from './components/DetailsSection'
import { HistorySection } from './components/HistorySection'
import { RedactionsSection } from './components/RedactionsSection'
import { ReferenceCheckSection } from './components/ReferenceCheckSection'
import { SourcesSection } from './components/SourcesSection'
import { TargetsSection } from './components/TargetsSection'
import { WorkEditionReviewSection } from './components/WorkEditionReviewSection'
import { WorkSyllabusReviewSection } from './components/WorkSyllabusReviewSection'

export const DetailsPage = () => (
  <>
    <DetailsSection />
    <WorkEditionReviewSection />
    <WorkSyllabusReviewSection />
    <ChamberDataCheckSection />
    <ChamberUpdateSection />
    <ReferenceCheckSection />
    <TargetsSection />
    <SourcesSection />
    <RedactionsSection />
    <HistorySection />
  </>
)

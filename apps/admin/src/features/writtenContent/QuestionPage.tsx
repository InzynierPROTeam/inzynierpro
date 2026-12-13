import { ComparisonSection } from './components/ComparisonSection'
import { DraftSection } from './components/DraftSection'
import { PathHistorySection } from './components/PathHistorySection'
import { PathsSection } from './components/PathsSection'
import { PublishedSection } from './components/PublishedSection'
import { QuestionSection } from './components/QuestionSection'
import { RevisionsSection } from './components/RevisionsSection'
import { WorkItemsSection } from './components/WorkItemsSection'

export const QuestionPage = () => (
  <>
    <QuestionSection />
    <DraftSection />
    <PublishedSection />
    <PathsSection />
    <RevisionsSection />
    <ComparisonSection />
    <PathHistorySection />
    <WorkItemsSection />
  </>
)

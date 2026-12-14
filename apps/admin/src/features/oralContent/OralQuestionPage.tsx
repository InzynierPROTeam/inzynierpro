import { OralDraftSection } from './components/draft/OralDraftSection'
import { OralComparisonSection } from './components/history/OralComparisonSection'
import { OralRevisionsSection } from './components/history/OralRevisionsSection'
import { OralStructureSection } from './components/history/OralStructureSection'
import { OralWorkItemsSection } from './components/history/OralWorkItemsSection'
import { KnowledgeChecksSection } from './components/knowledge-checks/KnowledgeChecksSection'
import { OralPathsSection } from './components/paths/OralPathsSection'
import { OralQuestionSection } from './components/profile/OralQuestionSection'
import { PublishedOralRevisionSection } from './components/published/PublishedOralRevisionSection'
import { OralRegionalLinksSection } from './components/regional-links/OralRegionalLinksSection'

export const OralQuestionPage = () => (
  <>
    <OralQuestionSection />
    <OralDraftSection />
    <PublishedOralRevisionSection />
    <KnowledgeChecksSection />
    <OralPathsSection />
    <OralRegionalLinksSection />
    <OralRevisionsSection />
    <OralComparisonSection />
    <OralStructureSection />
    <OralWorkItemsSection />
  </>
)

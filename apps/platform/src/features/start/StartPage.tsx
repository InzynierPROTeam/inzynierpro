import { CommunitySection } from './components/CommunitySection'
import { LearningAchievementsSection } from './components/LearningAchievementsSection'
import { OralStartSection } from './components/OralStartSection'
import { StartSection } from './components/StartSection'
import { StartShortcutsSection } from './components/StartShortcutsSection'
import { WrittenStartSection } from './components/WrittenStartSection'

export const StartPage = () => (
  <>
    <StartSection />
    <WrittenStartSection />
    <OralStartSection />
    <LearningAchievementsSection />
    <StartShortcutsSection />
    <CommunitySection />
  </>
)

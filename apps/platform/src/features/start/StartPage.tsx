import { CommunitySection } from './components/CommunitySection'
import { OralStartSection } from './components/OralStartSection'
import { StartSection } from './components/StartSection'
import { StartShortcutsSection } from './components/StartShortcutsSection'
import { WrittenStartSection } from './components/WrittenStartSection'

export const StartPage = () => (
  <>
    <StartSection />
    <WrittenStartSection />
    <OralStartSection />
    <StartShortcutsSection />
    <CommunitySection />
  </>
)

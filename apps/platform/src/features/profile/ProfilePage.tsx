import { ProfileBadgesSection } from './components/ProfileBadgesSection'
import { ProfileDetailsSection } from './components/ProfileDetailsSection'
import { ProfilePathsSection } from './components/ProfilePathsSection'
import { ProfileReportsSection } from './components/ProfileReportsSection'

export const ProfilePage = () => (
  <>
    <ProfileDetailsSection />
    <ProfileBadgesSection />
    <ProfilePathsSection />
    <ProfileReportsSection />
  </>
)

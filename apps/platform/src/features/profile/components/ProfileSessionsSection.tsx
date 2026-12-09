import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~platform/components/BackLink'

import { ActiveSessions } from './ActiveSessions'
import { RevokeAllSessionsButton } from './RevokeAllSessionsButton'

export const ProfileSessionsSection = () => (
  <section className="app-layout-section gap-8">
    <div className="flex flex-col gap-3">
      <BackLink fallback={{ to: '/profil' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>Aktywne sesje</SectionHeaderTitle>
          <SectionHeaderDescription>
            Sprawdź, na których urządzeniach jesteś zalogowany.
          </SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
    </div>
    <ActiveSessions />
    <RevokeAllSessionsButton />
  </section>
)

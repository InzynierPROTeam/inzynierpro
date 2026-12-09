import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import {
  Award,
  MonitorSmartphone,
  MessageSquarePlus,
  MessagesSquare,
  Milestone,
} from 'lucide-react'

import { AppReportTile } from './tiles/AppReportTile'
import { ProfileLinkTile } from './tiles/ProfileLinkTile'
import { StreakTile } from './tiles/StreakTile'

export const ProfileOverviewSection = () => (
  <section className="app-layout-section @container gap-8">
    <SectionHeader>
      <SectionHeaderContent>
        <SectionHeaderTitle render={<h1 />}>Profil użytkownika</SectionHeaderTitle>
        <SectionHeaderDescription>
          Twoje postępy, zgłoszenia i ustawienia konta
        </SectionHeaderDescription>
      </SectionHeaderContent>
    </SectionHeader>

    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-6 @3xl:flex-row">
        <StreakTile className="@3xl:flex-7" />
        <div className="flex flex-col gap-6 @xl:flex-row @3xl:flex-5 @3xl:flex-col">
          <ProfileLinkTile
            title="Odznaki i cegiełki"
            icon={<Award />}
            to="/profil/odznaki"
            description="Zobacz zdobyte odznaki i historię cegiełek"
            className="flex-1"
          />
          <ProfileLinkTile
            title="Twoje ścieżki nauki"
            icon={<Milestone />}
            to="/profil/sciezki"
            description="Zarządzaj swoimi ścieżkami i izbą okręgową"
            className="flex-1"
          />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-4 max-lg:@xl:grid-cols-2">
        <ProfileLinkTile
          size="xs"
          title="Moje zgłoszenia"
          icon={<MessagesSquare />}
          to="/profil/zgloszenia"
          description="Status zgłoszeń i odpowiedzi redakcji"
        />
        <AppReportTile size="xs" />
        <ProfileLinkTile
          size="xs"
          title="Zgłoś pytania z egzaminu"
          icon={<MessageSquarePlus />}
          to="/pytania-z-egzaminu"
          description="Zapisz pytania, które pamiętasz"
        />
        <ProfileLinkTile
          size="xs"
          title="Aktywne sesje"
          icon={<MonitorSmartphone />}
          to="/profil/sesje"
          description="Sprawdź, gdzie jesteś zalogowany"
        />
      </div>
    </div>
  </section>
)

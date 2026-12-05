import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Award, ClipboardCheck, MessageSquarePlus, MessagesSquare, Milestone } from 'lucide-react'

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

    <div className="grid grid-cols-12 gap-6">
      <StreakTile className="col-span-7 row-span-2 @max-3xl:col-span-full @max-3xl:row-span-1" />
      <ProfileLinkTile
        title="Odznaki i cegiełki"
        icon={<Award />}
        to="/profil/odznaki"
        description="Zobacz zdobyte odznaki i historię cegiełek"
        className="col-span-5 @max-3xl:col-span-6 @max-xl:col-span-full"
      />
      <ProfileLinkTile
        title="Twoje ścieżki nauki"
        icon={<Milestone />}
        to="/profil/sciezki"
        description="Zarządzaj swoimi ścieżkami i izbą okręgową"
        className="col-span-5 @max-3xl:col-span-6 @max-xl:col-span-full"
      />
      <ProfileLinkTile
        title="Moje zgłoszenia"
        icon={<MessagesSquare />}
        to="/profil/zgloszenia"
        description="Status zgłoszeń i odpowiedzi redakcji"
        className="col-span-4 @max-3xl:col-span-6 @max-xl:col-span-full"
      />
      <ProfileLinkTile
        title="Ankieta po egzaminie"
        icon={<ClipboardCheck />}
        to="/ankieta-po-egzaminie"
        description="Powiedz nam, jak poszedł Ci egzamin"
        className="col-span-4 @max-3xl:col-span-6 @max-xl:col-span-full"
      />
      <ProfileLinkTile
        title="Zgłoś pytania z egzaminu"
        icon={<MessageSquarePlus />}
        to="/pytania-z-egzaminu"
        description="Zapisz pytania, które pamiętasz"
        className="col-span-4 @max-3xl:col-span-full"
      />
    </div>
  </section>
)

import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~platform/components/BackLink'

import { AllNotifications } from './AllNotifications'
import { MarkAllNotificationsReadButton } from './MarkAllNotificationsReadButton'
import { NotificationsList } from './NotificationsList'

export const NotificationsSection = () => (
  <section className="app-layout-section gap-8">
    <div className="flex flex-col gap-3">
      <BackLink fallback={{ to: '/start' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>Powiadomienia</SectionHeaderTitle>
          <SectionHeaderDescription>
            Odznaki, aktualizacje materiałów i odpowiedzi redakcji na Twoje zgłoszenia.
          </SectionHeaderDescription>
        </SectionHeaderContent>
        <SectionHeaderActions>
          <MarkAllNotificationsReadButton />
        </SectionHeaderActions>
      </SectionHeader>
    </div>
    <NotificationsList>
      <AllNotifications />
    </NotificationsList>
  </section>
)

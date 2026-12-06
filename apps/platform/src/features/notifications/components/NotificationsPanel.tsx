import { Button } from '@inzpro/ui/components/button'
import { Link } from '@tanstack/react-router'

import { NotificationsList } from './NotificationsList'
import { RecentNotifications } from './RecentNotifications'

export const NotificationsPanel = () => (
  <div className="flex min-h-0 flex-col gap-3">
    <div className="max-h-96 overflow-y-auto">
      <NotificationsList>
        <RecentNotifications />
      </NotificationsList>
    </div>
    <Button
      variant="link"
      nativeButton={false}
      className="self-center"
      render={<Link to="/powiadomienia" />}
    >
      Zobacz wszystkie powiadomienia
    </Button>
  </div>
)

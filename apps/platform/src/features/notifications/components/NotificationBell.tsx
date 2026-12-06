import { unreadNotificationCountQueryOptions } from '@inzpro/queries/modules/notifications/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@inzpro/ui/components/popover'
import { useLocation } from '@tanstack/react-router'
import { Bell } from 'lucide-react'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { formatUnreadCount, unreadNotificationsLabel } from '../utils'
import { NotificationsPanel } from './NotificationsPanel'

const bellButtonClassName = 'relative max-lg:size-8'
const bellIconClassName = 'size-5 max-lg:size-4'

export const NotificationBell = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      fallback={<NotificationBellSkeleton />}
      errorFallback={() => <NotificationBellError />}
    >
      <SuspenseQuery
        options={unreadNotificationCountQueryOptions(apiHttpClient, user.id)}
        isDataEmpty={() => false}
      >
        {({ unreadCount }) => <NotificationBellPopover unreadCount={unreadCount} />}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const NotificationBellSkeleton = () => (
  <Button
    variant="outline"
    size="icon-lg"
    disabled
    className={bellButtonClassName}
    aria-label="Wczytywanie powiadomień"
  >
    <Bell className={bellIconClassName} />
  </Button>
)

const NotificationBellError = () => <NotificationBellPopover unreadCount={0} />

type NotificationBellPopoverProps = { unreadCount: number }

const NotificationBellPopover: React.FC<NotificationBellPopoverProps> = ({ unreadCount }) => {
  const pathname = useLocation({ select: location => location.pathname })

  return (
    <Popover key={pathname}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            size="icon-lg"
            className={bellButtonClassName}
            aria-label={unreadNotificationsLabel(unreadCount)}
          />
        }
      >
        <Bell className={bellIconClassName} />
        {unreadCount > 0 && (
          <span
            aria-hidden
            className="bg-primary text-primary-foreground absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-medium max-lg:h-4 max-lg:min-w-4 max-lg:text-[0.625rem]"
          >
            {formatUnreadCount(unreadCount)}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-96"
      >
        <PopoverTitle>Powiadomienia</PopoverTitle>
        <NotificationsPanel />
      </PopoverContent>
    </Popover>
  )
}

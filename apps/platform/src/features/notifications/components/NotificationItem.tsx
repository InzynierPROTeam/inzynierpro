import type { Notification } from '@inzpro/api-contracts/modules/notifications/responses'
import { Button } from '@inzpro/ui/components/button'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemHeader,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import { formatDate } from '@inzpro/utils/date'
import { Check } from 'lucide-react'
import type React from 'react'
import { cx } from 'tailwind-variants'
import { authenticatedRouteApi } from '~platform/features/auth/utils'

import { useMarkNotificationReadMutation } from '../hooks/useMarkNotificationReadMutation'

type NotificationItemProps = {
  notification: Notification
  icon: React.ReactNode
  title: string
  description: string
  action?: React.ReactNode
  children?: React.ReactNode
}

export const NotificationItem: React.FC<NotificationItemProps> = ({
  notification,
  icon,
  title,
  description,
  action,
  children,
}) => {
  const isUnread = notification.readAt === null

  return (
    <Item
      render={<li />}
      variant={isUnread ? 'muted' : 'outline'}
      size="sm"
      className="gap-2"
    >
      <ItemHeader>
        <div className="flex min-w-0 items-center gap-2">
          <IconWrapper
            variant="background"
            size="2xs"
          >
            {icon}
          </IconWrapper>
          <ItemTitle className={cx(!isUnread && 'font-normal')}>
            {title}
            {isUnread && <span className="sr-only">(nieprzeczytane)</span>}
          </ItemTitle>
        </div>
        <time
          className="text-muted-foreground shrink-0 text-xs"
          dateTime={notification.createdAt}
        >
          {formatDate(notification.createdAt)}
        </time>
      </ItemHeader>
      <ItemContent className="basis-full gap-1">
        <ItemDescription>{description}</ItemDescription>
        {children}
      </ItemContent>
      {(action !== undefined || isUnread) && (
        <ItemFooter className="min-w-0 flex-wrap">
          {action}
          {isUnread && <MarkNotificationReadButton notification={notification} />}
        </ItemFooter>
      )}
    </Item>
  )
}

type MarkNotificationReadButtonProps = { notification: Notification }

const MarkNotificationReadButton: React.FC<MarkNotificationReadButtonProps> = ({
  notification,
}) => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const markRead = useMarkNotificationReadMutation(user.id)

  return (
    <Button
      variant="ghost"
      size="sm"
      className="ml-auto"
      disabled={markRead.isPending}
      onClick={() => markRead.mutate({ params: { notificationId: notification.id } })}
    >
      <Check />
      Oznacz jako przeczytane
    </Button>
  )
}

export const NotificationItemSkeleton = () => (
  <Item
    render={<li />}
    variant="outline"
    size="sm"
    aria-hidden
    className="gap-2"
  >
    <ItemHeader>
      <div className="flex min-w-0 items-center gap-2">
        <Skeleton className="size-6 rounded-full" />
        <TextSkeleton
          size="sm"
          className="w-32"
        />
      </div>
      <TextSkeleton
        size="xs"
        className="w-16"
      />
    </ItemHeader>
    <ItemContent className="basis-full gap-1">
      <TextSkeleton size="sm" />
    </ItemContent>
  </Item>
)

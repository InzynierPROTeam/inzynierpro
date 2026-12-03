import type { Notification } from '@inzpro/api-contracts/modules/notifications/responses'
import { Button } from '@inzpro/ui/components/button'
import { IconWrapper } from '@inzpro/ui/components/icon-wrapper'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from '@inzpro/ui/components/item'
import { formatDate } from '@inzpro/utils/date'
import { Award, Check } from 'lucide-react'
import type React from 'react'
import { cx } from 'tailwind-variants'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { badgeNames } from '~platform/features/learningXp/config/badges'

import { useMarkNotificationRead } from '../hooks/useMarkNotificationRead'

type NotificationItemProps = { notification: Notification }

export const NotificationItem: React.FC<NotificationItemProps> = ({ notification }) => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const markRead = useMarkNotificationRead(user.id)
  const isUnread = notification.readAt === null

  return (
    <Item
      render={<li />}
      variant={isUnread ? 'muted' : 'outline'}
      size="sm"
    >
      <ItemMedia>
        <IconWrapper
          variant="background"
          size="sm"
        >
          <Award />
        </IconWrapper>
      </ItemMedia>
      <ItemContent className="gap-1">
        <ItemTitle className={cx(!isUnread && 'font-normal')}>
          Nowa odznaka
          {isUnread && <span className="sr-only">(nieprzeczytane)</span>}
        </ItemTitle>
        <ItemDescription>{badgeNames[notification.badge.code]}</ItemDescription>
        <time
          className="text-muted-foreground text-xs"
          dateTime={notification.createdAt}
        >
          {formatDate(notification.createdAt)}
        </time>
      </ItemContent>
      {isUnread && (
        <ItemActions>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Oznacz jako przeczytane"
            disabled={markRead.isPending}
            onClick={() => markRead.mutate({ params: { notificationId: notification.id } })}
          >
            <Check />
          </Button>
        </ItemActions>
      )}
    </Item>
  )
}

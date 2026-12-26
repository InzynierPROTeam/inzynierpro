import { unreadNotificationCountQueryOptions } from '@inzpro/queries/modules/notifications/queries'
import { Button } from '@inzpro/ui/components/button'
import { CheckCheck } from 'lucide-react'
import type React from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { useMarkAllNotificationsRead } from '../hooks/useMarkAllNotificationsRead'

export const MarkAllNotificationsReadButton = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const markAllRead = useMarkAllNotificationsRead(user.id)
  const withoutCount = <MarkAllReadButton disabled />

  return (
    <SuspenseQueryWrapper
      fallback={withoutCount}
      errorFallback={() => withoutCount}
    >
      <SuspenseQuery
        options={{
          ...unreadNotificationCountQueryOptions(apiHttpClient, user.id),
          select: ({ unreadCount }) => unreadCount === 0,
        }}
        isDataEmpty={() => false}
      >
        {isAllRead => (
          <MarkAllReadButton
            disabled={isAllRead || markAllRead.isPending}
            onClick={() => markAllRead.mutate()}
          />
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type MarkAllReadButtonProps = Pick<React.ComponentProps<typeof Button>, 'disabled' | 'onClick'>

const MarkAllReadButton: React.FC<MarkAllReadButtonProps> = props => (
  <Button
    variant="outline"
    {...props}
  >
    <CheckCheck />
    Oznacz wszystkie jako przeczytane
  </Button>
)

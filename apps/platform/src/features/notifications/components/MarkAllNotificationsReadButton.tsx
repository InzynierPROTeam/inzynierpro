import { unreadNotificationCountQueryOptions } from '@inzpro/queries/modules/notifications/queries'
import { Button } from '@inzpro/ui/components/button'
import { queryOptions } from '@tanstack/react-query'
import { CheckCheck } from 'lucide-react'
import type React from 'react'
import { RecoveringQuery } from '~platform/components/RecoveringQuery'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { useMarkAllNotificationsReadMutation } from '../hooks/useMarkAllNotificationsReadMutation'

export const MarkAllNotificationsReadButton = () => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const markAllRead = useMarkAllNotificationsReadMutation(user.id)

  const options = queryOptions({
    ...unreadNotificationCountQueryOptions(apiHttpClient, user.id),
    select: ({ unreadCount }) => unreadCount === 0,
  })

  const withoutCount = <MarkAllReadButton disabled />

  const withCount = (isAllRead: boolean) => (
    <MarkAllReadButton
      disabled={isAllRead || markAllRead.isPending}
      onClick={() => markAllRead.mutate()}
    />
  )

  return (
    <SuspenseQueryWrapper
      fallback={withoutCount}
      errorFallback={() => (
        <RecoveringQuery
          options={options}
          fallback={withoutCount}
        >
          {withCount}
        </RecoveringQuery>
      )}
    >
      <SuspenseQuery
        options={options}
        isDataEmpty={() => false}
      >
        {withCount}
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

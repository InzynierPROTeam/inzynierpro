import type { MaterialUpdateNotification } from '@inzpro/api-contracts/modules/notifications/responses'
import { Button } from '@inzpro/ui/components/button'
import { RefreshCw } from 'lucide-react'
import type React from 'react'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { useOpenMaterialUpdate } from '~platform/features/materialUpdates/hooks/useOpenMaterialUpdate'
import { materialUpdateSummary } from '~platform/features/materialUpdates/utils'

import { useMarkNotificationReadMutation } from '../hooks/useMarkNotificationReadMutation'
import { NotificationItem } from './NotificationItem'

type MaterialUpdateNotificationItemProps = { notification: MaterialUpdateNotification }

export const MaterialUpdateNotificationItem: React.FC<MaterialUpdateNotificationItemProps> = ({
  notification,
}) => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const markRead = useMarkNotificationReadMutation(user.id)
  const openMaterialUpdate = useOpenMaterialUpdate(user.id)

  const openChanges = async () => {
    if (notification.readAt === null) {
      markRead.mutate({ params: { notificationId: notification.id } })
    }

    await openMaterialUpdate(notification.materialUpdate)
  }

  return (
    <NotificationItem
      notification={notification}
      icon={<RefreshCw />}
      title="Aktualizacja materiału"
      description={materialUpdateSummary(notification.materialUpdate)}
      action={
        <Button
          variant="link"
          size="sm"
          className="h-auto p-0"
          onClick={() => void openChanges()}
        >
          Zobacz zmiany
        </Button>
      }
    />
  )
}

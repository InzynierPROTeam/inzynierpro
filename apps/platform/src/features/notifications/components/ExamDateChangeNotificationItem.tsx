import type { ExamDateChangeNotification } from '@inzpro/api-contracts/modules/notifications/responses'
import { Button } from '@inzpro/ui/components/button'
import { formatDate } from '@inzpro/utils/date'
import { useNavigate } from '@tanstack/react-router'
import { CalendarClock } from 'lucide-react'
import type React from 'react'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { useSelectPath } from '~platform/features/examPaths/hooks/useSelectPath'

import { useMarkNotificationReadMutation } from '../hooks/useMarkNotificationReadMutation'
import { NotificationItem } from './NotificationItem'

type ExamDateChangeNotificationItemProps = { notification: ExamDateChangeNotification }

export const ExamDateChangeNotificationItem: React.FC<ExamDateChangeNotificationItemProps> = ({
  notification,
}) => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const markRead = useMarkNotificationReadMutation(user.id)
  const selectPath = useSelectPath(user.id)
  const navigate = useNavigate()
  const { examDate } = notification

  const openSession = async () => {
    if (notification.readAt === null) {
      markRead.mutate({ params: { notificationId: notification.id } })
    }

    await selectPath(examDate.qualificationPathId)
    await navigate({ to: '/twoja-sesja' })
  }

  return (
    <NotificationItem
      notification={notification}
      icon={<CalendarClock />}
      title={
        examDate.isConfirmed
          ? 'Potwierdzona data egzaminu pisemnego'
          : 'Nowa data egzaminu pisemnego'
      }
      description={`${examDate.sessionName}: ${formatDate(examDate.writtenAt)}${examDate.isConfirmed ? '' : ' (niepotwierdzona)'}`}
      action={
        <Button
          variant="link"
          size="sm"
          className="h-auto p-0"
          onClick={() => void openSession()}
        >
          Zobacz terminy
        </Button>
      }
    />
  )
}

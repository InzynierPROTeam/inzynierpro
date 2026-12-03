import type { ReportResolvedNotification } from '@inzpro/api-contracts/modules/notifications/responses'
import { Button } from '@inzpro/ui/components/button'
import { Link } from '@tanstack/react-router'
import { MessageSquareReply } from 'lucide-react'
import type React from 'react'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { EditorReply } from '~platform/features/profile/components/reports/EditorReply'
import {
  mySubmissionsHash,
  submissionResolutionTitles,
  submissionTypeLabels,
} from '~platform/features/submissions/utils'

import { useMarkNotificationRead } from '../hooks/useMarkNotificationRead'
import { NotificationItem } from './NotificationItem'

type ReportResolvedNotificationItemProps = { notification: ReportResolvedNotification }

export const ReportResolvedNotificationItem: React.FC<ReportResolvedNotificationItemProps> = ({
  notification,
}) => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const markRead = useMarkNotificationRead(user.id)
  const { submission } = notification

  const markReadOnOpen = () => {
    if (notification.readAt === null) {
      markRead.mutate({ params: { notificationId: notification.id } })
    }
  }

  return (
    <NotificationItem
      notification={notification}
      icon={<MessageSquareReply />}
      title={submissionResolutionTitles[submission.status]}
      description={submissionTypeLabels[submission.type]}
    >
      <EditorReply reply={submission.editorReply} />
      <Button
        nativeButton={false}
        variant="link"
        size="sm"
        className="h-auto self-start p-0"
        render={
          <Link
            to="/profil"
            hash={mySubmissionsHash}
            onClick={markReadOnOpen}
          />
        }
      >
        Zobacz w Moich zgłoszeniach
      </Button>
    </NotificationItem>
  )
}

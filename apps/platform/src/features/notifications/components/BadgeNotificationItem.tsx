import type { BadgeEarnedNotification } from '@inzpro/api-contracts/modules/notifications/responses'
import { Award } from 'lucide-react'
import type React from 'react'
import { badgeNames } from '~platform/features/learningXp/config/badges'

import { NotificationItem } from './NotificationItem'

type BadgeNotificationItemProps = { notification: BadgeEarnedNotification }

export const BadgeNotificationItem: React.FC<BadgeNotificationItemProps> = ({ notification }) => (
  <NotificationItem
    notification={notification}
    icon={<Award />}
    title="Nowa odznaka"
    description={badgeNames[notification.badge.code]}
  />
)

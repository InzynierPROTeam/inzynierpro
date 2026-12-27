import type { Notification } from '@inzpro/api-contracts/modules/notifications/responses'
import {
  badgeEarnedNotification,
  examDateChangeNotification,
  materialUpdateNotification,
  reportResolvedNotification,
} from '@inzpro/domain/modules/notifications/notification'
import { Match } from 'effect'
import type React from 'react'

import { BadgeNotificationItem } from './BadgeNotificationItem'
import { ExamDateChangeNotificationItem } from './ExamDateChangeNotificationItem'
import { MaterialUpdateNotificationItem } from './MaterialUpdateNotificationItem'
import { ReportResolvedNotificationItem } from './ReportResolvedNotificationItem'

type NotificationEntriesProps = { notifications: ReadonlyArray<Notification> }

export const NotificationEntries: React.FC<NotificationEntriesProps> = ({ notifications }) =>
  notifications.map(notification =>
    Match.value(notification).pipe(
      Match.discriminatorsExhaustive('kind')({
        [badgeEarnedNotification]: badge => (
          <BadgeNotificationItem
            key={badge.id}
            notification={badge}
          />
        ),
        [materialUpdateNotification]: materialUpdate => (
          <MaterialUpdateNotificationItem
            key={materialUpdate.id}
            notification={materialUpdate}
          />
        ),
        [reportResolvedNotification]: reportResolved => (
          <ReportResolvedNotificationItem
            key={reportResolved.id}
            notification={reportResolved}
          />
        ),
        [examDateChangeNotification]: examDateChange => (
          <ExamDateChangeNotificationItem
            key={examDateChange.id}
            notification={examDateChange}
          />
        ),
      }),
    ),
  )

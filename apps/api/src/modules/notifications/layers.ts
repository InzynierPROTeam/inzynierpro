import { Layer } from 'effect'

import { BadgeNotificationsService } from './application/badge-notifications.service.js'
import { NotificationsDataService } from './application/learner-data.service.js'
import { MaterialUpdateNotificationsService } from './application/material-update-notifications.service.js'
import { ReportResolvedNotificationsService } from './application/report-resolved-notifications.service.js'
import * as NotificationsReaderPostgres from './infrastructure/notifications.reader.postgres.js'
import * as NotificationsRepositoryPostgres from './infrastructure/notifications.repository.postgres.js'

export const adapters = Layer.mergeAll(
  NotificationsReaderPostgres.layer,
  NotificationsRepositoryPostgres.layer,
)

export const services = Layer.mergeAll(
  BadgeNotificationsService.layer,
  MaterialUpdateNotificationsService.layer,
  NotificationsDataService.layer,
  ReportResolvedNotificationsService.layer,
)

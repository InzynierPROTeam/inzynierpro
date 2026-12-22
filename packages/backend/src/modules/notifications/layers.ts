import { Layer } from 'effect'

import { BadgeNotificationsService } from './application/BadgeNotificationsService.js'
import { NotificationsDataService } from './application/LearnerDataService.js'
import { MaterialUpdateNotificationsService } from './application/MaterialUpdateNotificationsService.js'
import { ReportResolvedNotificationsService } from './application/ReportResolvedNotificationsService.js'
import * as NotificationsReaderPostgres from './infrastructure/SqlNotificationsReader.js'
import * as NotificationsRepositoryPostgres from './infrastructure/SqlNotificationsRepository.js'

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

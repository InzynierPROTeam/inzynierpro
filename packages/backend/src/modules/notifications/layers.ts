import { Layer } from 'effect'

import { ExamDateAnnouncements } from './application/ExamDateAnnouncements.js'
import { NotificationAccountData } from './application/NotificationAccountData.js'
import { NotificationDelivery } from './application/NotificationDelivery.js'
import * as NotificationHandlers from './http/NotificationHandlers.js'
import * as SqlNotificationReader from './infrastructure/persistence/SqlNotificationReader.js'
import * as SqlNotificationRepository from './infrastructure/persistence/SqlNotificationRepository.js'

export const adapters = Layer.mergeAll(SqlNotificationReader.layer, SqlNotificationRepository.layer)

export const services = Layer.mergeAll(
  NotificationAccountData.layer,
  ExamDateAnnouncements.layer,
).pipe(Layer.provideMerge(NotificationDelivery.layer))

export const handlers = NotificationHandlers.layer

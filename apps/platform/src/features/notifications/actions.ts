import { runApi } from '@inzpro/api-client/lib/run-api'
import {
  markAllNotificationsRead,
  markNotificationRead,
  type MarkNotificationReadRequest,
} from '@inzpro/api-client/modules/notifications'
import { apiHttpClient } from '~platform/lib/api-client'

export const sendNotificationRead = (req: MarkNotificationReadRequest) =>
  runApi(markNotificationRead(req), apiHttpClient)

export const sendAllNotificationsRead = () => runApi(markAllNotificationsRead(), apiHttpClient)

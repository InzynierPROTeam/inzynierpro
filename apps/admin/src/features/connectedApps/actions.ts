import { runApi } from '@inzpro/api-client/lib/run-api'
import { disconnectApp, type DisconnectAppRequest } from '@inzpro/api-client/modules/connected-apps'
import { apiHttpClient } from '~admin/lib/api-client'

export const disconnectConnectedApp = (req: DisconnectAppRequest) =>
  runApi(disconnectApp(req), apiHttpClient)

import { runApi } from '@inzpro/api-client/lib/run-api'
import {
  startFavoritesSession,
  type StartFavoritesSessionRequest,
} from '@inzpro/api-client/modules/written-study'
import { apiHttpClient } from '~platform/lib/api-client'

export const startStudyFavoritesSession = (req: StartFavoritesSessionRequest) =>
  runApi(startFavoritesSession(req), apiHttpClient)

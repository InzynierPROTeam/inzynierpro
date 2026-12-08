import { runApi } from '@inzpro/api-client/lib/run-api'
import {
  startOralFavoritesSession,
  type StartOralFavoritesSessionRequest,
} from '@inzpro/api-client/modules/oral-study'
import { apiHttpClient } from '~platform/lib/api-client'

export const startStudyOralFavoritesSession = (req: StartOralFavoritesSessionRequest) =>
  runApi(startOralFavoritesSession(req), apiHttpClient)

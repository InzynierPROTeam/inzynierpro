import { runApi } from '@inzpro/api-client/lib/run-api'
import {
  tickChecklistItem,
  type TickChecklistItemRequest,
  untickChecklistItem,
  type UntickChecklistItemRequest,
} from '@inzpro/api-client/modules/qualification-process'
import { apiHttpClient } from '~platform/lib/api-client'

export const tickQualificationChecklistItem = (req: TickChecklistItemRequest) =>
  runApi(tickChecklistItem(req), apiHttpClient)

export const untickQualificationChecklistItem = (req: UntickChecklistItemRequest) =>
  runApi(untickChecklistItem(req), apiHttpClient)

import { runApi } from '@inzpro/api-client/lib/run-api'
import {
  saveEditorialGuidelines,
  type SaveEditorialGuidelinesRequest,
} from '@inzpro/api-client/modules/editorial-guidelines'
import { apiHttpClient } from '~admin/lib/api-client'

export const saveGuidelines = (req: SaveEditorialGuidelinesRequest) =>
  runApi(saveEditorialGuidelines(req), apiHttpClient)

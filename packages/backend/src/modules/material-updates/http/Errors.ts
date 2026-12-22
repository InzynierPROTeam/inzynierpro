import { MaterialUpdateNotFound } from '@inzpro/api-contracts/modules/material-updates/errors'
import { Effect } from 'effect'
import { logAndFailInternalServerError } from '~backend/runtime/http/InternalServerError.js'

export const failMaterialUpdatesRead = logAndFailInternalServerError(
  'Could not read the material update.',
)

export const materialUpdateNotFound = Effect.fail(
  new MaterialUpdateNotFound({
    type: 'material_update_not_found',
    message: 'This material update does not exist on the path.',
  }),
)

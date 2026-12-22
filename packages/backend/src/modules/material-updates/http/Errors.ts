import { MaterialUpdateNotFound } from '@inzpro/api-contracts/modules/material-updates/errors'
import { Effect } from 'effect'

export const materialUpdateNotFound = Effect.fail(new MaterialUpdateNotFound())

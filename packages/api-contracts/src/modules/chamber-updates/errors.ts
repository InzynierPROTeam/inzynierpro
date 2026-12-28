import { Schema } from 'effect'
import { ConflictAnnotations, contractError } from '~api-contracts/utils/api-error.js'

export class ChamberUpdateOutdated extends Schema.TaggedError<
  ChamberUpdateOutdated,
  { readonly brand: unique symbol }
>()(
  'ChamberUpdateOutdated',
  contractError(
    'chamber_update_outdated',
    'The record changed since this update was proposed. Reject it and propose again.',
  ),
  ConflictAnnotations(),
) {}

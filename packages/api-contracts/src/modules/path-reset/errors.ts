import { Schema } from 'effect'
import { contractError, ConflictAnnotations } from '~api-contracts/utils/api-error.js'

export class PathResetConflict extends Schema.TaggedError<
  PathResetConflict,
  { readonly brand: unique symbol }
>()(
  'PathResetConflict',
  contractError('path_reset_conflict', 'Your path changed elsewhere. Reload before resetting it.'),
  ConflictAnnotations(),
) {}

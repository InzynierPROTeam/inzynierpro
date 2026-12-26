import { Schema } from 'effect'
import { ConflictAnnotations, contractError } from '~api-contracts/utils/api-error.js'

export class WorkConflict extends Schema.TaggedError<
  WorkConflict,
  { readonly brand: unique symbol }
>()(
  'WorkConflict',
  contractError('work_conflict', 'The work item cannot be changed.'),
  ConflictAnnotations(),
) {}

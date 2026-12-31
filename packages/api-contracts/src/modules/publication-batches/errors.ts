import { Schema } from 'effect'
import { ConflictAnnotations, contractError } from '~api-contracts/utils/api-error.js'

export class PublicationBatchConflict extends Schema.TaggedError<
  PublicationBatchConflict,
  { readonly brand: unique symbol }
>()(
  'PublicationBatchConflict',
  contractError('publication_batch_conflict', 'One or more selected drafts cannot be published.'),
  ConflictAnnotations(),
) {}

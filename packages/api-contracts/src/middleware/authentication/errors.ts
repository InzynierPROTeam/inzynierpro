import { Schema } from 'effect'
import { contractError, UnauthorizedAnnotations } from '~api-contracts/utils/api-error.js'

export class Unauthenticated extends Schema.TaggedError<
  Unauthenticated,
  { readonly brand: unique symbol }
>()(
  'Unauthenticated',
  contractError('unauthenticated', 'A valid session is required.'),
  UnauthorizedAnnotations(),
) {}

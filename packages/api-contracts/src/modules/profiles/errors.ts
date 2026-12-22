import { Schema } from 'effect'
import { contractError, NotFoundAnnotations } from '~api-contracts/utils/api-error.js'

export class ProfileNotFound extends Schema.TaggedError<
  ProfileNotFound,
  { readonly brand: unique symbol }
>()(
  'ProfileNotFound',
  contractError('profile_not_found', 'The profile was not found.'),
  NotFoundAnnotations(),
) {}

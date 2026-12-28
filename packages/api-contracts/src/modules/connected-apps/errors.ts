import { Schema } from 'effect'
import { contractError, NotFoundAnnotations } from '~api-contracts/utils/api-error.js'

export class ConnectedAppNotFound extends Schema.TaggedError<
  ConnectedAppNotFound,
  { readonly brand: unique symbol }
>()(
  'ConnectedAppNotFound',
  contractError('connected_app_not_found', 'This application is not connected.'),
  NotFoundAnnotations(),
) {}

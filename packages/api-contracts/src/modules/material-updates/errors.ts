import { Schema } from 'effect'
import { contractError, NotFoundAnnotations } from '~api-contracts/utils/api-error.js'

export class MaterialUpdateNotFound extends Schema.TaggedError<
  MaterialUpdateNotFound,
  { readonly brand: unique symbol }
>()(
  'MaterialUpdateNotFound',
  contractError('material_update_not_found', 'This material update does not exist on the path.'),
  NotFoundAnnotations(),
) {}

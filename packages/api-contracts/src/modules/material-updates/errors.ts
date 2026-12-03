import { Schema } from 'effect'
import { errorFields, NotFoundAnnotations } from '~api-contracts/utils/api-error.js'

export class MaterialUpdateNotFound extends Schema.TaggedError<
  MaterialUpdateNotFound,
  { readonly brand: unique symbol }
>()('MaterialUpdateNotFound', errorFields('material_update_not_found'), NotFoundAnnotations()) {}

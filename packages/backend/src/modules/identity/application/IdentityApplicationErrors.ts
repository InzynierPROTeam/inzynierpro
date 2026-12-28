import { Schema } from 'effect'

export class ConnectedAppNotFound extends Schema.TaggedError<
  ConnectedAppNotFound,
  { readonly brand: unique symbol }
>()('ConnectedAppNotFound', {}) {}

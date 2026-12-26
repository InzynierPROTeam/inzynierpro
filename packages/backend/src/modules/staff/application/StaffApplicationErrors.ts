import { Schema } from 'effect'

export class StaffAccountNotFound extends Schema.TaggedError<
  StaffAccountNotFound,
  { readonly brand: unique symbol }
>()('StaffAccountNotFound', {}) {}

export class StaffAlreadyBootstrapped extends Schema.TaggedError<
  StaffAlreadyBootstrapped,
  { readonly brand: unique symbol }
>()('StaffAlreadyBootstrapped', {}) {}

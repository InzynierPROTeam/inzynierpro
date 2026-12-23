import { Schema } from 'effect'

export class StaffAccountMissing extends Schema.TaggedError<
  StaffAccountMissing,
  { readonly brand: unique symbol }
>()('StaffAccountMissing', {}) {}

export class StaffAlreadyBootstrapped extends Schema.TaggedError<
  StaffAlreadyBootstrapped,
  { readonly brand: unique symbol }
>()('StaffAlreadyBootstrapped', {}) {}

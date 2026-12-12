import { Email } from '@inzpro/domain/common/email'
import { Schema } from 'effect'

export const SignInSearch = Schema.Struct({
  redirect: Schema.optional(Schema.String),
  error: Schema.optional(Schema.String),
})

export const VerifyCodeSearch = Schema.Struct({
  email: Email,
  redirect: Schema.optional(Schema.String),
})

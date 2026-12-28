import { Schema } from 'effect'

export const ConsentSearch = Schema.Struct({
  client_id: Schema.String,
  redirect_uri: Schema.optional(Schema.String),
})

export const OAuthClient = Schema.Struct({
  client_name: Schema.optional(Schema.NullOr(Schema.String)),
})

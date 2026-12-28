import { Schema } from 'effect'

export const OauthClientKey = Schema.NonEmptyString.pipe(Schema.brand('OauthClientKey'))

export type OauthClientKey = typeof OauthClientKey.Type

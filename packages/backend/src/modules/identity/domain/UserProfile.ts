import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'

export const ProfileSettings = Schema.Struct({
  name: Schema.String,
  privateProfile: Schema.Boolean,
})

export type ProfileSettings = typeof ProfileSettings.Type

export const UserProfile = Schema.Struct({
  ...ProfileSettings.fields,
  userId: UserId,
  image: Schema.OptionFromNullOr(Schema.String),
})

export type UserProfile = typeof UserProfile.Type

import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Email } from '@inzpro/domain/common/email'
import { Uuid } from '@inzpro/domain/common/id'
import { UserRole } from '@inzpro/domain/common/role'
import { LoginSessionId } from '@inzpro/domain/modules/identity/login-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import * as Table from '~backend/runtime/database/Table.js'

const timestamps = {
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}

class UserRow extends Model.Class<UserRow>('backend/database/UserRow')({
  id: Model.GeneratedByDb(UserId),
  name: Schema.String,
  email: Email,
  emailVerified: Schema.Boolean,
  image: Model.FieldOption(Schema.String),
  privateProfile: Schema.Boolean,
  deletionRequestedAt: Model.FieldOption(DateTimeUtc),
  role: UserRole,
  ...timestamps,
}) {}

class AuthSessionRow extends Model.Class<AuthSessionRow>('backend/database/AuthSessionRow')({
  id: Model.GeneratedByDb(LoginSessionId),
  userId: UserId,
  token: Schema.NonEmptyString,
  expiresAt: DateTimeUtc,
  ipAddress: Model.FieldOption(Schema.String),
  userAgent: Model.FieldOption(Schema.String),
  ...timestamps,
}) {}

class AuthAccountRow extends Model.Class<AuthAccountRow>('backend/database/AuthAccountRow')({
  id: Model.GeneratedByDb(Uuid),
  userId: UserId,
  accountId: Schema.String,
  providerId: Schema.String,
  accessToken: Model.FieldOption(Schema.String),
  refreshToken: Model.FieldOption(Schema.String),
  idToken: Model.FieldOption(Schema.String),
  accessTokenExpiresAt: Model.FieldOption(DateTimeUtc),
  refreshTokenExpiresAt: Model.FieldOption(DateTimeUtc),
  scope: Model.FieldOption(Schema.String),
  password: Model.FieldOption(Schema.String),
  ...timestamps,
}) {}

class AuthVerificationRow extends Model.Class<AuthVerificationRow>(
  'backend/database/AuthVerificationRow',
)({
  id: Model.GeneratedByDb(Uuid),
  identifier: Schema.String,
  value: Schema.String,
  expiresAt: DateTimeUtc,
  ...timestamps,
}) {}

export const users = Table.make('users', UserRow)

export const authSessions = Table.make('auth_sessions', AuthSessionRow)

export const authAccounts = Table.make('auth_accounts', AuthAccountRow)

export const authVerifications = Table.make('auth_verifications', AuthVerificationRow)

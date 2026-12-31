import { DateTimeUtc } from '@inzpro/domain/common/date-time'
import { Email } from '@inzpro/domain/common/email'
import { Uuid } from '@inzpro/domain/common/id'
import { UserRole } from '@inzpro/domain/common/role'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { LoginSessionId } from '@inzpro/domain/modules/identity/login-session'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'
import { Model } from 'effect/schema'
import * as Table from '~backend/runtime/database/Table.js'

const timestamps = {
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}

const StringList = Schema.Array(Schema.String)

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

class OauthClientRow extends Model.Class<OauthClientRow>('backend/database/OauthClientRow')({
  id: Model.GeneratedByDb(Uuid),
  clientId: Schema.String,
  clientSecret: Model.FieldOption(Schema.String),
  clientDiscoveryId: Model.FieldOption(Schema.String),
  disabled: Model.FieldOption(Schema.Boolean),
  skipConsent: Model.FieldOption(Schema.Boolean),
  enableEndSession: Model.FieldOption(Schema.Boolean),
  subjectType: Model.FieldOption(Schema.String),
  scopes: Model.FieldOption(StringList),
  clientCredentialsScopes: Model.FieldOption(StringList),
  userId: Model.FieldOption(UserId),
  createdAt: Model.FieldOption(DateTimeUtc),
  updatedAt: Model.FieldOption(DateTimeUtc),
  name: Model.FieldOption(Schema.String),
  uri: Model.FieldOption(Schema.String),
  icon: Model.FieldOption(Schema.String),
  contacts: Model.FieldOption(StringList),
  tos: Model.FieldOption(Schema.String),
  policy: Model.FieldOption(Schema.String),
  softwareId: Model.FieldOption(Schema.String),
  softwareVersion: Model.FieldOption(Schema.String),
  softwareStatement: Model.FieldOption(Schema.String),
  redirectUris: StringList,
  postLogoutRedirectUris: Model.FieldOption(StringList),
  backchannelLogoutUri: Model.FieldOption(Schema.String),
  backchannelLogoutSessionRequired: Model.FieldOption(Schema.Boolean),
  tokenEndpointAuthMethod: Model.FieldOption(Schema.String),
  applicationType: Model.FieldOption(Schema.String),
  jwks: Model.FieldOption(Schema.String),
  jwksUri: Model.FieldOption(Schema.String),
  grantTypes: Model.FieldOption(StringList),
  responseTypes: Model.FieldOption(StringList),
  requirePkce: Model.FieldOption(Schema.Boolean),
  dpopBoundAccessTokens: Model.FieldOption(Schema.Boolean),
  referenceId: Model.FieldOption(Schema.String),
  metadata: Model.FieldOption(Schema.Json),
}) {}

class OauthResourceRow extends Model.Class<OauthResourceRow>('backend/database/OauthResourceRow')({
  id: Model.GeneratedByDb(Uuid),
  identifier: Schema.String,
  name: Schema.String,
  accessTokenTtl: Model.FieldOption(Schema.Int),
  refreshTokenTtl: Model.FieldOption(Schema.Int),
  signingAlgorithm: Model.FieldOption(Schema.String),
  signingKeyId: Model.FieldOption(Schema.String),
  allowedScopes: Model.FieldOption(StringList),
  customClaims: Model.FieldOption(Schema.Json),
  dpopBoundAccessTokensRequired: Model.FieldOption(Schema.Boolean),
  disabled: Model.FieldOption(Schema.Boolean),
  createdAt: Model.FieldOption(DateTimeUtc),
  updatedAt: Model.FieldOption(DateTimeUtc),
  policyVersion: Model.FieldOption(Schema.Int),
  metadata: Model.FieldOption(Schema.Json),
}) {}

class OauthClientResourceRow extends Model.Class<OauthClientResourceRow>(
  'backend/database/OauthClientResourceRow',
)({
  id: Model.GeneratedByDb(Uuid),
  clientId: Schema.String,
  resourceId: Schema.String,
  metadata: Model.FieldOption(Schema.Json),
  createdAt: Model.FieldOption(DateTimeUtc),
}) {}

class OauthRefreshTokenRow extends Model.Class<OauthRefreshTokenRow>(
  'backend/database/OauthRefreshTokenRow',
)({
  id: Model.GeneratedByDb(Uuid),
  token: Schema.String,
  clientId: Schema.String,
  sessionId: Model.FieldOption(LoginSessionId),
  userId: UserId,
  referenceId: Model.FieldOption(Schema.String),
  authorizationCodeId: Model.FieldOption(Schema.String),
  resources: Model.FieldOption(StringList),
  requestedUserInfoClaims: Model.FieldOption(StringList),
  expiresAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  revoked: Model.FieldOption(DateTimeUtc),
  rotatedAt: Model.FieldOption(DateTimeUtc),
  rotationReplayResponse: Model.FieldOption(Schema.String),
  rotationReplayExpiresAt: Model.FieldOption(DateTimeUtc),
  authTime: Model.FieldOption(DateTimeUtc),
  confirmation: Model.FieldOption(Schema.Json),
  scopes: StringList,
}) {}

class OauthAccessTokenRow extends Model.Class<OauthAccessTokenRow>(
  'backend/database/OauthAccessTokenRow',
)({
  id: Model.GeneratedByDb(Uuid),
  token: Schema.String,
  clientId: OauthClientKey,
  sessionId: Model.FieldOption(LoginSessionId),
  userId: Model.FieldOption(UserId),
  referenceId: Model.FieldOption(Schema.String),
  authorizationCodeId: Model.FieldOption(Schema.String),
  resources: Model.FieldOption(StringList),
  requestedUserInfoClaims: Model.FieldOption(StringList),
  refreshId: Model.FieldOption(Uuid),
  expiresAt: DateTimeUtc,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  revoked: Model.FieldOption(DateTimeUtc),
  confirmation: Model.FieldOption(Schema.Json),
  scopes: StringList,
}) {}

class OauthConsentRow extends Model.Class<OauthConsentRow>('backend/database/OauthConsentRow')({
  id: Model.GeneratedByDb(Uuid),
  clientId: Schema.String,
  userId: Model.FieldOption(UserId),
  referenceId: Model.FieldOption(Schema.String),
  resources: Model.FieldOption(StringList),
  requestedUserInfoClaims: Model.FieldOption(StringList),
  scopes: StringList,
  createdAt: Model.GeneratedByDb(DateTimeUtc),
  updatedAt: Model.GeneratedByDb(DateTimeUtc),
}) {}

class OauthClientAssertionRow extends Model.Class<OauthClientAssertionRow>(
  'backend/database/OauthClientAssertionRow',
)({
  id: Model.GeneratedByDb(Uuid),
  expiresAt: DateTimeUtc,
}) {}

export const users = Table.make('users', UserRow)

export const authSessions = Table.make('auth_sessions', AuthSessionRow)

export const authAccounts = Table.make('auth_accounts', AuthAccountRow)

export const authVerifications = Table.make('auth_verifications', AuthVerificationRow)

export const oauthClients = Table.make('oauth_clients', OauthClientRow)

export const oauthResources = Table.make('oauth_resources', OauthResourceRow)

export const oauthClientResources = Table.make('oauth_client_resources', OauthClientResourceRow)

export const oauthRefreshTokens = Table.make('oauth_refresh_tokens', OauthRefreshTokenRow)

export const oauthAccessTokens = Table.make('oauth_access_tokens', OauthAccessTokenRow)

export const oauthConsents = Table.make('oauth_consents', OauthConsentRow)

export const oauthClientAssertions = Table.make('oauth_client_assertions', OauthClientAssertionRow)

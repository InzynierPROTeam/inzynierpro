import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Permission } from '@inzpro/domain/common/permission'
import { UserRole } from '@inzpro/domain/common/role'
import { LoginSessionId } from '@inzpro/domain/modules/identity/login-session'
import { Schema } from 'effect'
import { SessionUser } from '~api-contracts/middleware/authentication/current-user.js'
import { CursorPaginatedResponse } from '~api-contracts/utils/pagination.js'

export const SessionIdentity = Schema.Struct({
  sessionId: LoginSessionId,
  user: SessionUser,
})

export const CurrentSessionResponse = Schema.Struct({
  ...SessionIdentity.fields,
  role: UserRole,
  permissions: Schema.Array(Permission),
})

export type CurrentSessionResponse = typeof CurrentSessionResponse.Type

export const LoginSession = Schema.Struct({
  id: LoginSessionId,
  token: Schema.NonEmptyString,
  userAgent: Schema.NullOr(Schema.String),
  createdAt: UtcIsoDateTime,
  expiresAt: UtcIsoDateTime,
})

export type LoginSession = typeof LoginSession.Type

export const LoginSessionsResponse = CursorPaginatedResponse(LoginSession)

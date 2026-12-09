import type { LoginSessionId } from '@inzpro/domain/modules/identity/login-session'
import type { DateTime, Option } from 'effect'

export type LoginSession = {
  readonly id: LoginSessionId
  readonly token: string
  readonly userAgent: Option.Option<string>
  readonly createdAt: DateTime.Utc
  readonly expiresAt: DateTime.Utc
}

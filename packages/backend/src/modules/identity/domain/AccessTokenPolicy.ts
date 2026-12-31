import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { mcpScope } from '@inzpro/domain/modules/identity/oauth'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Option } from 'effect'

export type StoredAccessToken = {
  readonly clientId?: OauthClientKey
  readonly userId: UserId
  readonly scopes: ReadonlyArray<string>
  readonly expiresAt: DateTime.Utc
  readonly revoked: boolean
  readonly accountPendingDeletion: boolean
}

export const mcpUserOf = (token: StoredAccessToken, now: DateTime.Utc): Option.Option<UserId> =>
  !token.revoked &&
  !token.accountPendingDeletion &&
  token.scopes.includes(mcpScope) &&
  DateTime.isGreaterThan(token.expiresAt, now)
    ? Option.some(token.userId)
    : Option.none()

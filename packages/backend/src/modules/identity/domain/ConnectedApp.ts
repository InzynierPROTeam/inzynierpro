import type { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import type { DateTime, Option } from 'effect'

export type ConnectedApp = {
  readonly clientId: OauthClientKey
  readonly name: Option.Option<string>
  readonly connectedAt: DateTime.Utc
}

import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { Schema } from 'effect'

export const ConnectedAppParams = Schema.Struct({
  clientId: OauthClientKey,
})

export type ConnectedAppParams = typeof ConnectedAppParams.Type

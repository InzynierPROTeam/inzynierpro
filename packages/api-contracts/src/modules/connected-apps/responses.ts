import { UtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { Schema } from 'effect'
import { OffsetPaginatedResponse } from '~api-contracts/utils/pagination.js'

export const ConnectedApp = Schema.Struct({
  clientId: OauthClientKey,
  name: Schema.NullOr(Schema.String),
  connectedAt: UtcIsoDateTime,
})

export type ConnectedApp = typeof ConnectedApp.Type

export const ConnectedAppsResponse = OffsetPaginatedResponse(ConnectedApp)

export type ConnectedAppsResponse = typeof ConnectedAppsResponse.Type

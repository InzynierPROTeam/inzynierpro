import type { ConnectedApp as ConnectedAppResponse } from '@inzpro/api-contracts/modules/connected-apps/responses'
import { dateTimeUtcToUtcIsoDateTime } from '@inzpro/domain/common/date-time'
import { Option } from 'effect'

import type { ConnectedApp } from '../domain/ConnectedApp.js'

export const toResponse = ({
  clientId,
  name,
  connectedAt,
}: ConnectedApp): ConnectedAppResponse => ({
  clientId,
  name: Option.getOrNull(name),
  connectedAt: dateTimeUtcToUtcIsoDateTime(connectedAt),
})

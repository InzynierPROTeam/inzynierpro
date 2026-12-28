import type { OffsetPage } from '@inzpro/domain/common/pagination'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Context, type Effect } from 'effect'
import type { OffsetPageRequest } from '~backend/runtime/database/OffsetPagination.js'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ConnectedApp } from '../../domain/ConnectedApp.js'

export class ConnectedAppReader extends Context.Service<
  ConnectedAppReader,
  {
    readonly findPage: (
      userId: UserId,
      page: OffsetPageRequest<never>,
    ) => Effect.Effect<OffsetPage<ConnectedApp>, InfrastructureError>
  }
>()('backend/identity/ConnectedAppReader') {}

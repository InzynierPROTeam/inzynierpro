import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { ConnectedAppNotFound } from '@inzpro/api-contracts/modules/connected-apps/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { mapOffsetPage } from '~backend/runtime/database/OffsetPagination.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as DisconnectAppCommand from '../application/DisconnectAppCommand.js'
import { ConnectedAppReader } from '../application/ports/ConnectedAppReader.js'
import * as ConnectedAppResponseMapper from './ConnectedAppResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'ConnectedApps', handlers =>
  handlers
    .handle('ListConnectedApps', ({ query }) =>
      Effect.gen(function* () {
        const currentUser = yield* CurrentUser
        const connectedAppReader = yield* ConnectedAppReader
        const page = yield* connectedAppReader.findPage(currentUser.id, query)

        return mapOffsetPage(page, ConnectedAppResponseMapper.toResponse)
      }),
    )
    .handle('DisconnectApp', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          DisconnectAppCommand.execute({ userId: user.id, clientId: params.clientId }),
        ),
        Effect.catchTags({
          ConnectedAppNotFound: () => Effect.fail(new ConnectedAppNotFound()),
        }),
      ),
    ),
)

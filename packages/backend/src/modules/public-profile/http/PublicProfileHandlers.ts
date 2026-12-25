import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { ProfileNotFound } from '@inzpro/api-contracts/modules/profiles/errors'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as GetPublicProfileQuery from '../application/GetPublicProfileQuery.js'
import * as PublicProfileResponseMapper from './PublicProfileResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'Profiles', handlers =>
  handlers.handle('GetPublicProfile', ({ params }) =>
    CurrentUser.pipe(
      Effect.flatMap(user =>
        GetPublicProfileQuery.execute({ viewerId: user.id, userId: params.userId }),
      ),
      Effect.map(PublicProfileResponseMapper.toResponse),
      Effect.catchTags({ ProfileNotFound: () => Effect.fail(new ProfileNotFound()) }),
    ),
  ),
)

import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { publicProfile } from '../application/PublicProfileQuery.js'
import { profileNotFound } from './Errors.js'
import { toPublicProfileDto } from './Mappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'Profiles', handlers =>
  handlers.handle('GetPublicProfile', ({ params }) =>
    Effect.flatMap(CurrentUser, user => publicProfile(user.id, params.userId)).pipe(
      Effect.map(toPublicProfileDto),
      Effect.catchTags({ ProfileNotFound: () => profileNotFound }),
    ),
  ),
)

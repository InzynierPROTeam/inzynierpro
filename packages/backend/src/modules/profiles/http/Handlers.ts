import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
} from '~backend/runtime/http/RateLimit.js'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { ProfileReader } from '../application/ProfileReader.js'
import { publicProfile } from '../application/PublicProfileQuery.js'
import { renameProfile } from '../application/RenameProfileCommand.js'
import { setProfilePrivacy } from '../application/SetProfilePrivacyCommand.js'
import { invalidProfileName, profileNotFound } from './Errors.js'
import { toProfileSettingsDto, toPublicProfileDto } from './Mappers.js'

export const layer = HttpApiBuilder.group(ServerApi, 'Profiles', handlers =>
  handlers
    .handle('GetProfileSettings', () =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user =>
            ProfileReader.use(profileReader => profileReader.profile(user.id)),
          ),
        ),
        Effect.flatMap(Option.match({ onNone: () => profileNotFound, onSome: Effect.succeed })),
        Effect.map(toProfileSettingsDto),
      ),
    )
    .handle('RenameProfile', ({ payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(Effect.flatMap(CurrentUser, user => renameProfile(user.id, payload.name))),
        Effect.catchTags({ InvalidProfileName: () => invalidProfileName }),
      ),
    )
    .handle('SetProfilePrivacy', ({ payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user => setProfilePrivacy(user.id, payload.privateProfile)),
        ),
      ),
    )
    .handle('GetPublicProfile', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(Effect.flatMap(CurrentUser, user => publicProfile(user.id, params.userId))),
        Effect.map(toPublicProfileDto),
        Effect.catchTags({ ProfileNotFound: () => profileNotFound }),
      ),
    ),
)

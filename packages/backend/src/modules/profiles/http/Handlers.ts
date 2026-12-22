import { Api } from '@inzpro/api-contracts/api'
import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { failXpRead } from '~backend/modules/learning-xp/http/Errors.js'
import { failPreparationRead } from '~backend/modules/preparation/http/Errors.js'
import { failStreakRead } from '~backend/modules/streak/http/Errors.js'
import {
  accountReadLimit,
  accountWriteLimit,
  limitByUser,
} from '~backend/runtime/http/RateLimit.js'

import { ProfileReader } from '../application/ProfileReader.js'
import { publicProfile } from '../application/PublicProfileQuery.js'
import { renameProfile } from '../application/RenameProfileCommand.js'
import { setProfilePrivacy } from '../application/SetProfilePrivacyCommand.js'
import { failProfileRead, failProfileWrite, invalidProfileName, profileNotFound } from './Errors.js'
import { toProfileSettingsDto, toPublicProfileDto } from './Mappers.js'

export const layer = HttpApiBuilder.group(Api, 'Profiles', handlers =>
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
        Effect.catchTags({ ProfileReadError: failProfileRead }),
      ),
    )
    .handle('RenameProfile', ({ payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(Effect.flatMap(CurrentUser, user => renameProfile(user.id, payload.name))),
        Effect.catchTags({
          InvalidProfileName: () => invalidProfileName,
          ProfileWriteError: failProfileWrite,
        }),
      ),
    )
    .handle('SetProfilePrivacy', ({ payload }) =>
      limitByUser(accountWriteLimit).pipe(
        Effect.andThen(
          Effect.flatMap(CurrentUser, user => setProfilePrivacy(user.id, payload.privateProfile)),
        ),
        Effect.catchTags({ ProfileWriteError: failProfileWrite }),
      ),
    )
    .handle('GetPublicProfile', ({ params }) =>
      limitByUser(accountReadLimit).pipe(
        Effect.andThen(Effect.flatMap(CurrentUser, user => publicProfile(user.id, params.userId))),
        Effect.map(toPublicProfileDto),
        Effect.catchTags({
          ProfileNotFound: () => profileNotFound,
          ProfileReadError: failProfileRead,
          XpReadError: failXpRead,
          StreakReadError: failStreakRead,
          PreparationReadError: failPreparationRead,
        }),
      ),
    ),
)

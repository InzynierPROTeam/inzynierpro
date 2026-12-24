import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { ProfileNotFound } from '@inzpro/api-contracts/modules/profiles/errors'
import { InvalidRequest } from '@inzpro/api-contracts/utils/api-error'
import { profileNameMaxLength } from '@inzpro/domain/modules/profiles/profile'
import { Effect, Option } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import { ProfileReader } from '../application/ports/ProfileReader.js'
import * as RenameProfileCommand from '../application/RenameProfileCommand.js'
import * as SetProfilePrivacyCommand from '../application/SetProfilePrivacyCommand.js'
import * as ProfileSettingsResponseMapper from './ProfileSettingsResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'ProfileSettings', handlers =>
  handlers
    .handle('GetProfileSettings', () =>
      Effect.gen(function* () {
        const currentUser = yield* CurrentUser
        const profileReader = yield* ProfileReader
        const profile = yield* profileReader.findProfile(currentUser.id)

        if (Option.isNone(profile)) {
          return yield* new ProfileNotFound()
        }

        return ProfileSettingsResponseMapper.toResponse(profile.value)
      }),
    )
    .handle('RenameProfile', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          RenameProfileCommand.execute({ userId: user.id, name: payload.name }),
        ),
        Effect.map(ProfileSettingsResponseMapper.toResponse),
        Effect.catchTags({
          InvalidProfileName: () =>
            Effect.fail(
              new InvalidRequest({
                message: `The profile name must have 1 to ${profileNameMaxLength} characters after trimming.`,
              }),
            ),
        }),
      ),
    )
    .handle('SetProfilePrivacy', ({ payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          SetProfilePrivacyCommand.execute({
            userId: user.id,
            privateProfile: payload.privateProfile,
          }),
        ),
        Effect.map(ProfileSettingsResponseMapper.toResponse),
      ),
    ),
)

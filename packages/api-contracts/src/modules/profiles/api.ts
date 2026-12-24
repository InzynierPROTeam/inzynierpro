import { HttpApiEndpoint, HttpApiGroup } from 'effect/http-api'
import { Authentication } from '~api-contracts/middleware/authentication/api.js'
import { AccountReadLimit, AccountWriteLimit } from '~api-contracts/middleware/rate-limit/api.js'
import { ProfileNotFound } from '~api-contracts/modules/profiles/errors.js'
import { InvalidRequest } from '~api-contracts/utils/api-error.js'

import { PublicProfileParams, RenameProfilePayload, SetProfilePrivacyPayload } from './requests.js'
import { ProfileSettings, PublicProfile } from './responses.js'

export const GetProfileSettingsEndpoint = HttpApiEndpoint.get('GetProfileSettings', '/profile', {
  success: ProfileSettings,
  error: [ProfileNotFound],
}).middleware(AccountReadLimit)

export const RenameProfileEndpoint = HttpApiEndpoint.put('RenameProfile', '/profile/name', {
  payload: RenameProfilePayload,
  success: ProfileSettings,
  error: [InvalidRequest],
}).middleware(AccountWriteLimit)

export const SetProfilePrivacyEndpoint = HttpApiEndpoint.put(
  'SetProfilePrivacy',
  '/profile/privacy',
  {
    payload: SetProfilePrivacyPayload,
    success: ProfileSettings,
    error: [InvalidRequest],
  },
).middleware(AccountWriteLimit)

// CONTRACT: Another user's private profile fails with ProfileNotFound, like a missing user.
export const GetPublicProfileEndpoint = HttpApiEndpoint.get(
  'GetPublicProfile',
  '/users/:userId/profile',
  {
    params: PublicProfileParams,
    success: PublicProfile,
    error: [InvalidRequest, ProfileNotFound],
  },
).middleware(AccountReadLimit)

export const ProfileSettingsApi = HttpApiGroup.make('ProfileSettings')
  .add(GetProfileSettingsEndpoint)
  .add(RenameProfileEndpoint)
  .add(SetProfilePrivacyEndpoint)
  .middleware(Authentication)

export const ProfilesApi = HttpApiGroup.make('Profiles')
  .add(GetPublicProfileEndpoint)
  .middleware(Authentication)

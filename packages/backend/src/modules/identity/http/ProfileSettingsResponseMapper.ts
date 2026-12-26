import type { ProfileSettings as ProfileSettingsResponse } from '@inzpro/api-contracts/modules/profiles/responses'

import type { ProfileSettings } from '../domain/UserProfile.js'

export const toResponse = (settings: ProfileSettings): ProfileSettingsResponse => ({
  name: settings.name,
  privateProfile: settings.privateProfile,
})

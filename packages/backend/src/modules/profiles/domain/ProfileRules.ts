import type { UserId } from '@inzpro/domain/modules/identity/user'

import type { UserProfile } from './ProfileModel.js'

export const canViewProfile = (viewerId: UserId, profile: UserProfile) =>
  !profile.privateProfile || profile.userId === viewerId

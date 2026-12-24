import type { UserId } from '@inzpro/domain/modules/identity/user'

import type { UserProfile } from './UserProfile.js'

export const canViewProfile = (viewerId: UserId, profile: UserProfile) =>
  !profile.privateProfile || profile.userId === viewerId

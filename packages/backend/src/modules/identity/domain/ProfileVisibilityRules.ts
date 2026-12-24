import type { UserId } from '@inzpro/domain/modules/identity/user'

export const canViewProfile = (
  viewerId: UserId,
  profile: { readonly userId: UserId; readonly privateProfile: boolean },
) => !profile.privateProfile || profile.userId === viewerId

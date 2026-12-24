import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Option } from 'effect'
import { AccountProgress } from '~backend/modules/gamification/public.js'
import { canViewProfile, UserProfiles } from '~backend/modules/identity/public.js'
import { LearnerPaths } from '~backend/modules/preparation/public.js'

import { ProfileNotFound } from '../domain/Errors.js'
import type { PublicProfile } from '../domain/ProfileModel.js'

export const publicProfile = Effect.fn('Profiles.publicProfile')(function* (
  viewerId: UserId,
  userId: UserId,
) {
  const userProfiles = yield* UserProfiles
  const learnerPaths = yield* LearnerPaths
  const accountProgress = yield* AccountProgress

  const profile = yield* userProfiles.findProfile(userId)

  if (Option.isNone(profile) || !canViewProfile(viewerId, profile.value)) {
    return yield* new ProfileNotFound()
  }

  const progress = yield* accountProgress.find(userId)
  const paths = yield* learnerPaths.active(userId)

  return {
    profile: profile.value,
    ...progress,
    paths,
  } satisfies PublicProfile
})

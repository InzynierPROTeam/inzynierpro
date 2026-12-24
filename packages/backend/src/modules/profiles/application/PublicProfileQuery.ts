import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Option } from 'effect'
import { canViewProfile, UserProfiles } from '~backend/modules/identity/public.js'
import { accountLearningXp } from '~backend/modules/learning-xp/application/LearningXpQuery.js'
import { LearnerPaths } from '~backend/modules/preparation/public.js'
import { currentStreak } from '~backend/modules/streak/application/StreakQuery.js'

import { ProfileNotFound } from '../domain/Errors.js'
import type { PublicProfile } from '../domain/ProfileModel.js'

export const publicProfile = Effect.fn('Profiles.publicProfile')(function* (
  viewerId: UserId,
  userId: UserId,
) {
  const userProfiles = yield* UserProfiles
  const learnerPaths = yield* LearnerPaths

  const profile = yield* userProfiles.findProfile(userId)

  if (Option.isNone(profile) || !canViewProfile(viewerId, profile.value)) {
    return yield* new ProfileNotFound()
  }

  const xp = yield* accountLearningXp(userId)
  const streak = yield* currentStreak(userId)
  const paths = yield* learnerPaths.active(userId)

  return {
    profile: profile.value,
    totalXp: xp.total,
    badges: xp.badges,
    currentStreak: streak.currentStreak,
    paths,
  } satisfies PublicProfile
})

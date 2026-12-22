import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Option } from 'effect'
import { accountLearningXp } from '~backend/modules/learning-xp/application/LearningXpQuery.js'
import { PreparationReader } from '~backend/modules/preparation/application/PreparationReader.js'
import { currentStreak } from '~backend/modules/streak/application/StreakQuery.js'

import { ProfileNotFound } from '../domain/Errors.js'
import type { PublicProfile } from '../domain/ProfileModel.js'
import { canViewProfile } from '../domain/ProfileRules.js'
import { ProfileReader } from './ProfileReader.js'

export const publicProfile = Effect.fn('Profiles.publicProfile')(function* (
  viewerId: UserId,
  userId: UserId,
) {
  const profileReader = yield* ProfileReader
  const preparationReader = yield* PreparationReader

  const profile = yield* profileReader.profile(userId)

  if (Option.isNone(profile) || !canViewProfile(viewerId, profile.value)) {
    return yield* new ProfileNotFound()
  }

  const xp = yield* accountLearningXp(userId)
  const streak = yield* currentStreak(userId)
  const paths = yield* preparationReader.activePaths(userId)

  return {
    profile: profile.value,
    totalXp: xp.total,
    badges: xp.badges,
    currentStreak: streak.currentStreak,
    paths,
  } satisfies PublicProfile
})

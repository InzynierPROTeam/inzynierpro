import type { UserId } from '@inzpro/domain/modules/identity/user'
import { DateTime, Effect } from 'effect'
import { studyDayOf } from '~backend/modules/learning/public.js'

import * as StreakPolicy from '../domain/StreakPolicy.js'
import { ProgressReader } from './ports/ProgressReader.js'

export const execute = Effect.fn('Gamification.GetStreakQuery.execute')(function* (userId: UserId) {
  const progressReader = yield* ProgressReader
  const now = yield* DateTime.now
  const state = yield* progressReader.streakState(userId, studyDayOf(now).start)

  return StreakPolicy.streakOf(state, now)
})

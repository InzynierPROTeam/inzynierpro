import { Effect } from 'effect'

import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { readAttemptView } from './AttemptView.js'
import { requireExamAccess } from './ExamAccess.js'

export const execute = Effect.fn('GetMockExamAttemptQuery.execute')(function* (key: AttemptKey) {
  yield* requireExamAccess(key.userId, key.pathId)

  return yield* readAttemptView(key)
})

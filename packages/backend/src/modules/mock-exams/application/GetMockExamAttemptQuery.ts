import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { Effect } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { readAttemptView } from './AttemptView.js'

export const execute = Effect.fn('MockExams.GetMockExamAttemptQuery.execute')(function* (
  key: AttemptKey,
) {
  const preparationAccess = yield* PreparationAccess
  yield* preparationAccess.require(key.userId, key.pathId, { part: writtenExamAccess })

  return yield* readAttemptView(key)
})

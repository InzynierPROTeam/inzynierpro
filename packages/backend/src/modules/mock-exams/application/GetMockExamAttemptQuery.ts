import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { Effect } from 'effect'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'

import type { AttemptKey } from '../domain/MockExamAttempt.js'
import { readAttemptView } from './AttemptView.js'

export const execute = Effect.fn('GetMockExamAttemptQuery.execute')(function* (key: AttemptKey) {
  const preparationAccessService = yield* PreparationAccessService
  yield* preparationAccessService.require(key.userId, key.pathId, { part: writtenExamAccess })

  return yield* readAttemptView(key)
})

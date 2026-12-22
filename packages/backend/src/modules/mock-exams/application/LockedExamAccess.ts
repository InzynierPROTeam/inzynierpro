import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { AssignmentService } from '~backend/modules/preparation/public.js'

import { requireExamAccess } from './ExamAccess.js'

export const requireLockedExamAccess = Effect.fn('LockedExamAccess.requireLockedExamAccess')(
  function* (userId: UserId, pathId: QualificationPathId) {
    const assignmentService = yield* AssignmentService

    yield* assignmentService.lockForShare(userId, pathId)

    return yield* requireExamAccess(userId, pathId)
  },
)

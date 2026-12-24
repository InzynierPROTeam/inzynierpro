import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { PreparationAccessService } from '~backend/modules/preparation/public.js'
import { AssignmentService } from '~backend/modules/preparation/public.js'

export const requireLockedExamAccess = Effect.fn('LockedExamAccess.requireLockedExamAccess')(
  function* (userId: UserId, pathId: QualificationPathId) {
    const assignmentService = yield* AssignmentService
    const preparationAccessService = yield* PreparationAccessService

    yield* assignmentService.lockForShare(userId, pathId)

    return yield* preparationAccessService.require(userId, pathId, { part: writtenExamAccess })
  },
)

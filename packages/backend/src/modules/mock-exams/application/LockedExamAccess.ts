import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect } from 'effect'
import { PathAssignments, PreparationAccess } from '~backend/modules/preparation/public.js'

export const requireLockedExamAccess = Effect.fn('LockedExamAccess.requireLockedExamAccess')(
  function* (userId: UserId, pathId: QualificationPathId) {
    const pathAssignments = yield* PathAssignments
    const preparationAccess = yield* PreparationAccess

    yield* pathAssignments.lockForShare(userId, pathId)

    return yield* preparationAccess.require(userId, pathId, { part: writtenExamAccess })
  },
)

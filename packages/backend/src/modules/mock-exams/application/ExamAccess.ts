import type { UserId } from '@inzpro/domain/modules/identity/user'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { requirePathAccess } from '~backend/modules/preparation/public.js'

export const requireExamAccess = (userId: UserId, pathId: QualificationPathId) =>
  requirePathAccess(userId, pathId, { part: writtenExamAccess })

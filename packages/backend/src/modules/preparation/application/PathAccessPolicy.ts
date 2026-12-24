import type { UserId } from '@inzpro/domain/modules/identity/user'
import { type ExamPart, includesExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { PathPermissionDenied } from '~backend/modules/preparation/domain/Errors.js'

import { PreparationReader } from './PreparationReader.js'

export type PathAccess = {
  readonly part?: ExamPart
  readonly includeArchived?: boolean
}

export const checkPathAccess = (
  preparationReader: typeof PreparationReader.Service,
  userId: UserId,
  pathId: QualificationPathId,
  { part, includeArchived = false }: PathAccess = {},
) =>
  Effect.gen(function* () {
    const found = yield* preparationReader.path(userId, pathId)
    const assignment = Option.getOrUndefined(found)

    if (
      assignment === undefined ||
      (assignment.archived && !includeArchived) ||
      (part !== undefined && !includesExamPart(assignment.accessScope, part))
    ) {
      return yield* new PathPermissionDenied()
    }

    return assignment
  })

export const requirePathAccess = (
  userId: UserId,
  pathId: QualificationPathId,
  options?: PathAccess,
) => PreparationReader.use(reader => checkPathAccess(reader, userId, pathId, options))

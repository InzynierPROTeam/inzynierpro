import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type {
  ChecklistItemId,
  UserQualificationChecklistId,
} from '@inzpro/domain/modules/qualification-process/checklist'
import { Effect } from 'effect'
import { requirePathAccess } from '~api/modules/preparation/application/path-access.policy.js'
import { PreparationRepository } from '~api/modules/preparation/application/preparation.repository.js'
import {
  ChecklistItemNotFound,
  ChecklistNotCurrent,
} from '~api/modules/qualification-process/domain/errors.js'

import { openCurrentChecklist } from './current-checklist.service.js'
import { QualificationChecklistReader } from './qualification-checklist.reader.js'

export const requireCurrentChecklistItem = Effect.fn(
  'QualificationProcess.requireCurrentChecklistItem',
)(function* (
  userId: UserId,
  pathId: QualificationPathId,
  checklistId: UserQualificationChecklistId,
  itemId: ChecklistItemId,
) {
  const preparationRepository = yield* PreparationRepository
  const qualificationChecklistReader = yield* QualificationChecklistReader

  yield* preparationRepository.lockUser(userId)
  const assignment = yield* requirePathAccess(userId, pathId)
  const checklist = yield* openCurrentChecklist(userId, pathId, assignment)

  if (checklist.id !== checklistId) {
    return yield* new ChecklistNotCurrent()
  }

  const items = yield* qualificationChecklistReader.items(assignment.generalChamberId)

  if (!items.some(item => item.id === itemId)) {
    return yield* new ChecklistItemNotFound()
  }

  const ticks = yield* qualificationChecklistReader.ticks([checklist.id])

  return {
    assignment,
    checklist,
    isTicked: ticks.some(tick => tick.itemId === itemId),
  }
})

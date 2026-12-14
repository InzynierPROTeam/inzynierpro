import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type {
  ChecklistItemId,
  UserQualificationChecklistId,
} from '@inzpro/domain/modules/qualification-process/checklist'
import { Context, Layer, Effect } from 'effect'
import type { UserLockError } from '~api/modules/identity/application/errors.js'
import { UserLockService } from '~api/modules/identity/application/user-lock.service.js'
import type { PreparationReadError } from '~api/modules/preparation/application/errors.js'
import { checkPathAccess } from '~api/modules/preparation/application/path-access.policy.js'
import { PreparationReader } from '~api/modules/preparation/application/preparation.reader.js'
import type { PathPermissionDenied } from '~api/modules/preparation/domain/errors.js'
import type { UserQualificationPath } from '~api/modules/preparation/domain/preparation.model.js'

import type { ChecklistHeader } from '../domain/checklist.model.js'
import { ChecklistItemNotFound, ChecklistNotCurrent } from '../domain/errors.js'
import { CurrentChecklistService } from './current-checklist.service.js'
import type { QualificationProcessWriteError, QualificationProcessReadError } from './errors.js'
import { QualificationChecklistReader } from './qualification-checklist.reader.js'

export class ChecklistItemService extends Context.Service<
  ChecklistItemService,
  {
    readonly requireCurrentChecklistItem: (
      userId: UserId,
      pathId: QualificationPathId,
      checklistId: UserQualificationChecklistId,
      itemId: ChecklistItemId,
    ) => Effect.Effect<
      {
        readonly assignment: UserQualificationPath
        readonly checklist: ChecklistHeader
        readonly isTicked: boolean
      },
      | QualificationProcessWriteError
      | UserLockError
      | PathPermissionDenied
      | PreparationReadError
      | QualificationProcessReadError
      | ChecklistNotCurrent
      | ChecklistItemNotFound
    >
  }
>()('api/modules/qualification-process/ChecklistItemService') {
  static readonly layer = Layer.effect(
    ChecklistItemService,
    Effect.gen(function* () {
      const currentChecklistService = yield* CurrentChecklistService
      const qualificationChecklistReader = yield* QualificationChecklistReader
      const userLockService = yield* UserLockService
      const preparationReader = yield* PreparationReader

      const requireCurrentChecklistItem = Effect.fn(
        'ChecklistItemService.requireCurrentChecklistItem',
      )(function* (
        userId: UserId,
        pathId: QualificationPathId,
        checklistId: UserQualificationChecklistId,
        itemId: ChecklistItemId,
      ) {
        yield* userLockService.lockUser(userId)
        const assignment = yield* checkPathAccess(preparationReader, userId, pathId)

        const checklist = yield* currentChecklistService.openCurrentChecklist(
          userId,
          pathId,
          assignment,
        )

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

      return ChecklistItemService.of({ requireCurrentChecklistItem })
    }),
  )
}

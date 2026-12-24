import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import type {
  ChecklistItemId,
  UserQualificationChecklistId,
} from '@inzpro/domain/modules/qualification-process/checklist'
import { Context, Layer, Effect } from 'effect'
import { UserLockService } from '~backend/modules/identity/application/UserLockService.js'
import { checkPathAccess } from '~backend/modules/preparation/application/PathAccessPolicy.js'
import { PreparationReader } from '~backend/modules/preparation/application/PreparationReader.js'
import type { PathPermissionDenied } from '~backend/modules/preparation/domain/Errors.js'
import type { UserQualificationPath } from '~backend/modules/preparation/domain/PreparationModel.js'
import { OfficialProcess } from '~backend/modules/qualifications/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type { ChecklistHeader } from '../domain/ChecklistModel.js'
import { ChecklistItemNotFound, ChecklistNotCurrent } from '../domain/Errors.js'
import { CurrentChecklistService } from './CurrentChecklistService.js'
import { QualificationChecklistReader } from './QualificationChecklistReader.js'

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
      InfrastructureError | PathPermissionDenied | ChecklistNotCurrent | ChecklistItemNotFound
    >
  }
>()('api/modules/qualification-process/ChecklistItemService') {
  static readonly layer = Layer.effect(
    ChecklistItemService,
    Effect.gen(function* () {
      const currentChecklistService = yield* CurrentChecklistService
      const qualificationChecklistReader = yield* QualificationChecklistReader
      const officialProcess = yield* OfficialProcess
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

        const items = yield* officialProcess.checklistItems(assignment.generalChamberId)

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

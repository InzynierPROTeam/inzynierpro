import type { Uuid } from '@inzpro/domain/common/id'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QuestionContentRevisionKind } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { createTaskOperation } from '@inzpro/domain/modules/staff/staff-activity'
import {
  type WorkPriority,
  workKindTask,
  workStatusOpen,
} from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { EditorialQuestions } from '~backend/modules/learning-content/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { WorkChangeRefused } from '../../domain/WorkItemErrors.js'
import { WorkItemEvent } from '../../domain/WorkItemEvent.js'
import { historyOf } from '../../domain/WorkItemHistory.js'
import { WorkItemRepository } from '../ports/WorkItemRepository.js'

type Input = {
  readonly actorId: UserId
  readonly title: string
  readonly description: string
  readonly priority: WorkPriority
  readonly targets: ReadonlyArray<{
    readonly type: QuestionContentRevisionKind
    readonly targetId: Uuid
  }>
}

export const execute = Effect.fn('EditorialWork.CreateTaskCommand.execute')(function* ({
  actorId,
  title,
  description,
  priority,
  targets,
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const workItemRepository = yield* WorkItemRepository
  const editorialQuestions = yield* EditorialQuestions

  const create = Effect.gen(function* () {
    const previews = yield* editorialQuestions.previews(
      [],
      targets.map(target => target.targetId),
    )

    const isCurrent = targets.every(target =>
      previews.some(
        preview =>
          preview.current && preview.type === target.type && preview.questionId === target.targetId,
      ),
    )

    if (!isCurrent || new Set(targets.map(target => target.targetId)).size !== targets.length) {
      return yield* new WorkChangeRefused({ reason: 'target_not_accepted' })
    }

    const id = yield* workItemRepository.create({
      kind: workKindTask,
      title: Option.some(title),
      description,
      priority,
      status: workStatusOpen,
      previousId: Option.none(),
      questionId: Option.none(),
    })

    yield* workItemRepository.save(
      targets.map(target => WorkItemEvent.TargetAdded({ itemId: id, target })),
    )
    yield* workItemRepository.addHistoryEvents(
      Option.some(actorId),
      historyOf(
        WorkItemEvent.StatusChanged({
          itemId: id,
          status: workStatusOpen,
          reason: Option.none(),
        }),
      ),
    )

    return { id }
  })

  return yield* transaction.run(
    staffChanges.perform(actorId, workItemsHandlePermission, create, ({ id }) => ({
      operation: createTaskOperation,
      resourceId: id,
    })),
  )
}, InfrastructureError.wrap('CreateTaskCommand'))

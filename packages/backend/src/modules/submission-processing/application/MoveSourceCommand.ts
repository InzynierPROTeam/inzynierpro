import type { Uuid } from '@inzpro/domain/common/id'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { moveSourceOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import {
  transferOutcomes,
  WorkItemCommand,
  WorkItems,
} from '~backend/modules/editorial-work/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { SubmissionOutcomes, SubmissionRedactions } from '~backend/modules/submissions/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { toSubmissionOutcome, toSubmissionReference } from './SubmissionReferencePolicy.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
  readonly targetId: WorkItemId
  readonly sourceId: Uuid
}

export const execute = Effect.fn('MoveSourceCommand.execute')(function* ({
  actorId,
  itemId,
  targetId,
  sourceId,
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const workItems = yield* WorkItems
  const submissionOutcomes = yield* SubmissionOutcomes
  const submissionRedactions = yield* SubmissionRedactions

  yield* transaction.run(
    staffChanges.perform(
      actorId,
      workItemsHandlePermission,
      workItems.lock(itemId).pipe(
        Effect.flatMap(item =>
          Effect.gen(function* () {
            const to = yield* workItems.lock(targetId)

            yield* workItems.apply(
              Option.some(actorId),
              item,
              WorkItemCommand.MoveSource({ to, sourceId }),
            )

            const moved = item.sources.filter(source => source.id === sourceId)

            for (const source of moved) {
              yield* submissionRedactions.move(
                item.id,
                to.id,
                Option.some(toSubmissionReference(source)),
              )
            }

            yield* submissionOutcomes.apply(transferOutcomes(moved, to).map(toSubmissionOutcome))
          }),
        ),
      ),
      () => ({ operation: moveSourceOperation, resourceId: itemId }),
    ),
  )
}, InfrastructureError.wrap('MoveSourceCommand'))

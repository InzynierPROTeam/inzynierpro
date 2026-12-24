import type { Uuid } from '@inzpro/domain/common/id'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { detachSourceOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type { EditorReply } from '@inzpro/domain/modules/submissions/submission'
import type { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import {
  detachOutcome,
  WorkItemCommand,
  WorkItems,
} from '~backend/modules/editorial-work/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { SubmissionOutcomes } from '~backend/modules/submissions/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { toSubmissionOutcome } from './SubmissionReferencePolicy.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
  readonly sourceId: Uuid
  readonly reply: EditorReply
}

export const execute = Effect.fn('DetachSourceCommand.execute')(function* ({
  actorId,
  itemId,
  sourceId,
  reply,
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const workItems = yield* WorkItems
  const submissionOutcomes = yield* SubmissionOutcomes

  yield* transaction.run(
    staffChanges.perform(
      actorId,
      workItemsHandlePermission,
      workItems.lock(itemId).pipe(
        Effect.flatMap(item =>
          Effect.gen(function* () {
            yield* workItems.apply(
              Option.some(actorId),
              item,
              WorkItemCommand.DetachSource({ sourceId }),
            )
            yield* submissionOutcomes.apply(
              item.sources
                .filter(source => source.id === sourceId)
                .map(source => toSubmissionOutcome(detachOutcome(source, reply))),
            )
          }),
        ),
      ),
      () => ({ operation: detachSourceOperation, resourceId: itemId }),
    ),
  )
}, InfrastructureError.wrap('DetachSourceCommand'))

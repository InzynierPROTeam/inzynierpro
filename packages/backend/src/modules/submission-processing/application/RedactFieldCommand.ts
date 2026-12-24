import type { Uuid } from '@inzpro/domain/common/id'
import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { redactFieldOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type { RedactionField, WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import {
  WorkChangeRefused,
  WorkItemCommand,
  WorkItems,
} from '~backend/modules/editorial-work/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { SubmissionRedactions } from '~backend/modules/submissions/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { toSubmissionReference } from './SubmissionReferencePolicy.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
  readonly sourceId: Uuid
  readonly position: number
  readonly field: RedactionField
}

export const execute = Effect.fn('RedactFieldCommand.execute')(function* ({
  actorId,
  itemId,
  sourceId,
  position,
  field,
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const workItems = yield* WorkItems
  const submissionRedactions = yield* SubmissionRedactions

  yield* transaction.run(
    staffChanges.perform(
      actorId,
      workItemsHandlePermission,
      workItems.lock(itemId).pipe(
        Effect.flatMap(item =>
          Effect.gen(function* () {
            const source = item.sources.find(attached => attached.id === sourceId)

            if (source === undefined) {
              return yield* new WorkChangeRefused({ reason: 'source_not_attached' })
            }

            const redactionId = yield* submissionRedactions.redact(
              actorId,
              item.id,
              toSubmissionReference(source),
              { position, field },
            )

            if (Option.isNone(redactionId)) {
              return yield* new WorkChangeRefused({ reason: 'field_not_redactable' })
            }

            yield* workItems.apply(
              Option.some(actorId),
              item,
              WorkItemCommand.RecordRedaction({
                sourceId,
                position,
                field,
                redactionId: redactionId.value,
              }),
            )
          }),
        ),
      ),
      () => ({ operation: redactFieldOperation, resourceId: itemId }),
    ),
  )
}, InfrastructureError.wrap('RedactFieldCommand'))

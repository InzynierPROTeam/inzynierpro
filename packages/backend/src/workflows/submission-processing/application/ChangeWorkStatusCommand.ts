import { workItemsHandlePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { changeWorkStatusOperation } from '@inzpro/domain/modules/staff/staff-activity'
import type { EditorReply } from '@inzpro/domain/modules/submissions/submission'
import type { WorkItemId, WorkStatus } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import {
  type ReplyOverride,
  statusOutcomes,
  WorkItemCommand,
  WorkItems,
} from '~backend/modules/editorial-work/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { SubmissionOutcomes } from '~backend/modules/submissions/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import * as SubmissionReferencePolicy from '../domain/SubmissionReferencePolicy.js'

type Input = {
  readonly actorId: UserId
  readonly itemId: WorkItemId
  readonly status: Exclude<WorkStatus, 'merged'>
  readonly reply: Option.Option<EditorReply>
  readonly overrides: ReadonlyArray<ReplyOverride>
}

export const execute = Effect.fn('SubmissionProcessing.ChangeWorkStatusCommand.execute')(
  function* ({ actorId, itemId, status, reply, overrides }: Input) {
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
                WorkItemCommand.ChangeStatus({ status, reply, overrides }),
              )
              yield* submissionOutcomes.apply(
                statusOutcomes(item, status, reply, overrides).map(
                  SubmissionReferencePolicy.toSubmissionOutcome,
                ),
              )
            }),
          ),
        ),
        () => ({ operation: changeWorkStatusOperation, resourceId: itemId }),
      ),
    )
  },
)

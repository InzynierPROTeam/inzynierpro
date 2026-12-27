import type { Uuid } from '@inzpro/domain/common/id'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { clearCompatibilityFlagOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { DateTime, Effect } from 'effect'
import { ContentProposals } from '~backend/modules/learning-content/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { CompatibilityFlagNotFound } from '../domain/ContentProposalErrors.js'

type Input = {
  readonly actorId: UserId
  readonly revisionId: Uuid
}

export const execute = Effect.fn('ContentProposals.ClearCompatibilityFlagCommand.execute')(
  function* ({ actorId, revisionId }: Input) {
    const transaction = yield* Transaction
    const staffChanges = yield* StaffChanges
    const contentProposals = yield* ContentProposals

    return yield* transaction.run(
      staffChanges.perform(
        actorId,
        contentEditPermission,
        Effect.gen(function* () {
          const cleared = yield* contentProposals.clearFlag(revisionId, {
            actorId,
            at: yield* DateTime.now,
          })

          if (!cleared) {
            return yield* new CompatibilityFlagNotFound()
          }
        }),
        () => ({ operation: clearCompatibilityFlagOperation, resourceId: revisionId }),
      ),
    )
  },
)

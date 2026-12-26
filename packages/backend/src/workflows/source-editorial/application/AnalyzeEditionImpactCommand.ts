import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { analyzeEditionImpactOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import type { EditionPair } from '~backend/modules/sources/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { openReferenceChecks } from './ReferenceCheckOpening.js'

type Input = {
  readonly actorId: UserId
  readonly editions: EditionPair
}

export const execute = Effect.fn('SourceEditorial.AnalyzeEditionImpactCommand.execute')(function* ({
  actorId,
  editions,
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges

  yield* transaction.run(
    staffChanges.perform(
      actorId,
      sourcesManagePermission,
      openReferenceChecks(actorId, editions),
      () => ({ operation: analyzeEditionImpactOperation, resourceId: editions.toEditionId }),
    ),
  )
})

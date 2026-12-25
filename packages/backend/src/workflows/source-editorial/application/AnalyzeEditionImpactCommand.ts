import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { analyzeEditionImpactOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { ReferenceChecks } from '~backend/modules/editorial-work/public.js'
import { EditionComparisons, type EditionPair } from '~backend/modules/sources/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'

import { openReferenceChecks } from './ReferenceCheckOpening.js'

type Input = {
  readonly actorId: UserId
  readonly editions: EditionPair
}

export const execute = Effect.fn('AnalyzeEditionImpactCommand.execute')(function* ({
  actorId,
  editions,
}: Input) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges
  const editionComparisons = yield* EditionComparisons
  const referenceChecks = yield* ReferenceChecks

  yield* transaction.run(
    staffChanges.perform(
      actorId,
      sourcesManagePermission,
      openReferenceChecks(editionComparisons, referenceChecks, actorId, editions),
      () => ({ operation: analyzeEditionImpactOperation, resourceId: editions.toEditionId }),
    ),
  )
})

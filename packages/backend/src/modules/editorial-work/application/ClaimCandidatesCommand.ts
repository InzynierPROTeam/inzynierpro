import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type { ClaimFilters } from '../domain/ClaimFilters.js'
import { CandidateEditingService } from './CandidateEditingService.js'

type Input = { readonly actorId: UserId; readonly filters: typeof ClaimFilters.Type }

export const execute = Effect.fn('EditorialWork.ClaimCandidatesCommand.execute')(function* ({
  actorId,
  filters,
}: Input) {
  const staffChanges = yield* StaffChanges
  const candidateEditingService = yield* CandidateEditingService

  return yield* (yield* Transaction).run(
    staffChanges.perform(
      actorId,
      contentEditPermission,
      candidateEditingService.claim(actorId, filters),
      rows => ({
        operation: 'next_candidates',
        resourceId: rows[0]?.id ?? actorId,
      }),
    ),
  )
})

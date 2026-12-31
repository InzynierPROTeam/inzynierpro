import type { Uuid } from '@inzpro/domain/common/id'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { CandidateEditingService } from './CandidateEditingService.js'
import type { Decision } from './ports/CandidateRepository.js'

type Input = {
  readonly requireClaim?: boolean
  readonly actorId: UserId
  readonly input: Decision
  readonly id: Uuid
}

export const execute = Effect.fn('EditorialWork.DecideCandidateCommand.execute')(function* ({
  actorId,
  requireClaim,
  id,
  input,
}: Input) {
  const staffChanges = yield* StaffChanges
  const candidateEditingService = yield* CandidateEditingService

  return yield* (yield* Transaction)
    .run(
      staffChanges.perform(
        actorId,
        contentEditPermission,
        candidateEditingService.decide(actorId, id, input, requireClaim ?? false),
        () => ({
          operation: 'decide_candidate',
          resourceId: id,
        }),
      ),
    )
    .pipe(Effect.catchTag('RefusedDecision', () => Effect.succeed(false)))
})

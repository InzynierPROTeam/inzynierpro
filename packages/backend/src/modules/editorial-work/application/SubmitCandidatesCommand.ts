import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { CandidateRepository, type CandidateSubmission } from './ports/CandidateRepository.js'

type Input = { readonly actorId: UserId; readonly input: CandidateSubmission }

export const execute = Effect.fn('EditorialWork.SubmitCandidatesCommand.execute')(function* ({
  actorId,
  input,
}: Input) {
  const staffChanges = yield* StaffChanges
  const candidateRepository = yield* CandidateRepository

  return yield* (yield* Transaction).run(
    staffChanges.perform(
      actorId,
      contentEditPermission,
      candidateRepository.submit(actorId, input),
      result => ({
        operation: 'submit_candidates',
        resourceId: result.batchId,
      }),
    ),
  )
})

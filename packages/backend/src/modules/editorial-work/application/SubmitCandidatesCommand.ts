import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { CandidateIntakeService } from './CandidateIntakeService.js'
import { type CandidateSubmission } from './ports/CandidateRepository.js'

type Input = { readonly actorId: UserId; readonly input: CandidateSubmission }

export const execute = Effect.fn('EditorialWork.SubmitCandidatesCommand.execute')(function* ({
  actorId,
  input,
}: Input) {
  const candidateIntakeService = yield* CandidateIntakeService
  const transaction = yield* Transaction

  return yield* transaction.run(candidateIntakeService.submit(actorId, input))
})

import { Effect } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { CandidateEditingService } from './CandidateEditingService.js'

export const execute = Effect.fn('EditorialWork.ExpireCandidatesCommand.execute')(function* () {
  const transaction = yield* Transaction
  const candidateEditingService = yield* CandidateEditingService

  yield* transaction.run(candidateEditingService.expire)
})

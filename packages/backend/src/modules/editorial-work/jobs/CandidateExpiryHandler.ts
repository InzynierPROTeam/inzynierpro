import { Effect } from 'effect'

import * as CandidateQueue from '../application/CandidateQueue.js'

export const handle = Effect.fn('EditorialWork.CandidateExpiryHandler.handle')(function* () {
  yield* CandidateQueue.expire()
})

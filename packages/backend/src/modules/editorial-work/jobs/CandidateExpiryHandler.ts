import { Effect } from 'effect'

import * as ExpireCandidatesCommand from '../application/ExpireCandidatesCommand.js'

export const handle = Effect.fn('EditorialWork.CandidateExpiryHandler.handle')(function* () {
  yield* ExpireCandidatesCommand.execute()
})

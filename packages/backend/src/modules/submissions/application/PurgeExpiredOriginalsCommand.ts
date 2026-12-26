import { DateTime, Effect } from 'effect'

import { RedactionRepository } from './ports/RedactionRepository.js'

export const execute = Effect.fn('Submissions.PurgeExpiredOriginalsCommand.execute')(function* () {
  const redactionRepository = yield* RedactionRepository

  yield* redactionRepository.purgeExpired(yield* DateTime.now)
})

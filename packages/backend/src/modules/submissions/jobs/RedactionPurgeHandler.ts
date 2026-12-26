import { Effect } from 'effect'

import * as PurgeExpiredOriginalsCommand from '../application/PurgeExpiredOriginalsCommand.js'

export const handle = Effect.fn('Submissions.RedactionPurgeHandler.handle')(function* () {
  yield* PurgeExpiredOriginalsCommand.execute()
})

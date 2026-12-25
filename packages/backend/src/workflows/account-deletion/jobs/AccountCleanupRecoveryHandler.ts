import { Effect } from 'effect'

import * as RecoverAccountDeletionsCommand from '../application/RecoverAccountDeletionsCommand.js'

export const handle = Effect.fn('AccountCleanupRecoveryHandler.handle')(function* () {
  yield* RecoverAccountDeletionsCommand.execute()
})

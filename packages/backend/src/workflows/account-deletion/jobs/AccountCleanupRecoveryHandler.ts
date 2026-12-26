import { Effect } from 'effect'

import * as RecoverAccountDeletionsCommand from '../application/RecoverAccountDeletionsCommand.js'

export const handle = Effect.fn('AccountDeletion.AccountCleanupRecoveryHandler.handle')(
  function* () {
    yield* RecoverAccountDeletionsCommand.execute()
  },
)

import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { Effect } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { EditionPublication } from './EditionPublication.js'

type Input = { readonly actorId: UserId; readonly editionId: DocumentEditionId }

export const execute = Effect.fn('Sources.PublishEditionCommand.execute')(function* (input: Input) {
  const transaction = yield* Transaction

  const editionPublication = yield* EditionPublication

  return yield* transaction.run(editionPublication.publish(input.actorId, input.editionId))
})

import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { Effect, Option } from 'effect'
import { EditionPublication } from '~backend/modules/sources/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { openReferenceChecks } from './ReferenceCheckOpening.js'

type Input = {
  readonly actorId: UserId
  readonly editionId: DocumentEditionId
}

export const execute = Effect.fn('SourceEditorial.SetCurrentEditionCommand.execute')(function* ({
  actorId,
  editionId,
}: Input) {
  const transaction = yield* Transaction
  const editionPublication = yield* EditionPublication

  yield* transaction.run(
    Effect.gen(function* () {
      const previous = yield* editionPublication.makeCurrent(actorId, editionId)

      if (Option.isSome(previous)) {
        yield* openReferenceChecks(actorId, {
          fromEditionId: previous.value,
          toEditionId: editionId,
        })
      }
    }),
  )
})

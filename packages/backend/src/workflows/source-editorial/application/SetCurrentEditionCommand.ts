import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { ReferenceChecks } from '~backend/modules/editorial-work/public.js'
import { EditionComparisons, EditionPublication } from '~backend/modules/sources/public.js'

import { openReferenceChecks } from './ReferenceCheckOpening.js'

type Input = {
  readonly actorId: UserId
  readonly editionId: DocumentEditionId
}

export const execute = Effect.fn('SetCurrentEditionCommand.execute')(function* ({
  actorId,
  editionId,
}: Input) {
  const transaction = yield* Transaction
  const editionPublication = yield* EditionPublication
  const editionComparisons = yield* EditionComparisons
  const referenceChecks = yield* ReferenceChecks

  yield* transaction.run(
    Effect.gen(function* () {
      const previous = yield* editionPublication.makeCurrent(actorId, editionId)

      if (Option.isSome(previous)) {
        yield* openReferenceChecks(editionComparisons, referenceChecks, actorId, {
          fromEditionId: previous.value,
          toEditionId: editionId,
        })
      }
    }),
  )
})

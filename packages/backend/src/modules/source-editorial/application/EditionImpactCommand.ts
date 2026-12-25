import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { analyzeEditionImpactOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { ReferenceChecks } from '~backend/modules/editorial-work/public.js'
import {
  EditionComparisons,
  EditionPublication,
  type EditionPair,
} from '~backend/modules/sources/public.js'
import { StaffAccess, StaffChanges } from '~backend/modules/staff/public.js'

const openChecks = Effect.fn('SourceEditorial.openChecks')(function* (
  actor: UserId,
  pair: EditionPair,
) {
  const { documentId, fragments, published } = yield* EditionComparisons.use(service =>
    service.compare(pair),
  )

  yield* ReferenceChecks.use(referenceChecks =>
    referenceChecks.register({
      actorId: actor,
      documentId,
      editions: pair,
      fragments,
      isPublished: published,
    }),
  )
})

export const analyzeEditionImpact = Effect.fn('SourceEditorial.analyzeEditionImpact')(function* (
  actor: UserId,
  pair: EditionPair,
) {
  const transaction = yield* Transaction
  const staffChanges = yield* StaffChanges

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* staffChanges.lockAccess
      yield* StaffAccess.use(staffAccess => staffAccess.require(actor, sourcesManagePermission))
      yield* openChecks(actor, pair)
      yield* StaffChanges.use(staffChanges =>
        staffChanges.record({
          actorId: actor,
          operation: analyzeEditionImpactOperation,
          resourceId: pair.toEditionId,
        }),
      )

      return { id: pair.toEditionId }
    }),
  )
})

export const setCurrentEdition = Effect.fn('SourceEditorial.setCurrentEdition')(function* (
  actor: UserId,
  id: DocumentEditionId,
) {
  const transaction = yield* Transaction

  return yield* transaction.run(
    Effect.gen(function* () {
      const previous = yield* EditionPublication.use(service => service.makeCurrent(actor, id))

      if (Option.isSome(previous)) {
        yield* openChecks(actor, { fromEditionId: previous.value, toEditionId: id })
      }

      return { id }
    }),
  )
})

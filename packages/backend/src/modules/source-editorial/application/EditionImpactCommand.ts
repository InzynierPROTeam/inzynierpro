import { sourcesManagePermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { analyzeEditionImpactOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { EditionComparisonService } from '~backend/modules/learning-content/application/EditionComparisonService.js'
import { EditionWriteService } from '~backend/modules/learning-content/application/EditionWriteService.js'
import type { EditionPair } from '~backend/modules/learning-content/domain/EditionImpactModel.js'
import { requirePermission } from '~backend/modules/staff/application/StaffAccessPolicy.js'
import { StaffAccountService } from '~backend/modules/staff/application/StaffAccountService.js'
import { StaffActivityService } from '~backend/modules/staff/application/StaffActivityService.js'
import { ReferenceCheckService } from '~backend/modules/work-items/application/ReferenceCheckService.js'

const openChecks = Effect.fn('SourceEditorial.openChecks')(function* (
  actor: UserId,
  pair: EditionPair,
) {
  const { documentId, fragments, published } = yield* EditionComparisonService.use(service =>
    service.compare(pair),
  )

  yield* ReferenceCheckService.use(service =>
    service.registerChecks(actor, documentId, pair, fragments, published),
  )
})

export const analyzeEditionImpact = Effect.fn('SourceEditorial.analyzeEditionImpact')(function* (
  actor: UserId,
  pair: EditionPair,
) {
  const transaction = yield* Transaction
  const staffAccountService = yield* StaffAccountService

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* staffAccountService.lockManagement
      yield* requirePermission(actor, sourcesManagePermission)
      yield* openChecks(actor, pair)
      yield* StaffActivityService.use(service =>
        service.record({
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
      const previous = yield* EditionWriteService.use(service => service.makeCurrent(actor, id))

      if (Option.isSome(previous)) {
        yield* openChecks(actor, { fromEditionId: previous.value, toEditionId: id })
      }

      return { id }
    }),
  )
})

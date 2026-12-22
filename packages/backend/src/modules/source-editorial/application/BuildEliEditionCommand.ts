import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { EliBuildService } from '~backend/modules/learning-content/application/EliBuildService.js'
import { EditionReviewService } from '~backend/modules/work-items/application/EditionReviewService.js'

export const buildEliEdition = Effect.fn('SourceEditorial.buildEliEdition')(function* (
  id: EliBuildId,
) {
  const eliBuildService = yield* EliBuildService
  const prepared = yield* eliBuildService.prepare(id)

  if (Option.isNone(prepared)) {
    return false
  }

  const transaction = yield* Transaction
  const editionReviewService = yield* EditionReviewService

  return yield* transaction.run(
    Effect.gen(function* () {
      const completed = yield* prepared.value.finalize

      if (Option.isSome(completed)) {
        yield* editionReviewService.registerBuild(
          completed.value.editionId,
          id,
          completed.value.published,
        )
      }

      return Option.isSome(completed)
    }),
  )
})

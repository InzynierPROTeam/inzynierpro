import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { EliImportLoading, EliImportStoring } from '~backend/modules/sources/public.js'
import { EditionReviewService } from '~backend/modules/work-items/application/EditionReviewService.js'

export const buildEliEdition = Effect.fn('SourceEditorial.buildEliEdition')(
  function* (id: EliBuildId) {
    const eliImportLoading = yield* EliImportLoading
    const loaded = yield* eliImportLoading.load(id)

    if (Option.isNone(loaded)) {
      return false
    }

    const transaction = yield* Transaction
    const editionReviewService = yield* EditionReviewService
    const eliImportStoring = yield* EliImportStoring

    return yield* transaction.run(
      Effect.gen(function* () {
        const completed = yield* eliImportStoring.store(loaded.value)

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
  },
  (effect, id) =>
    Effect.tapError(effect, error =>
      EliImportStoring.use(eliImportStoring => eliImportStoring.recordFailure(id, error)),
    ),
)

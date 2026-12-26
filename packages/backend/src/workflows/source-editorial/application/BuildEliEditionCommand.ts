import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { Effect, Option } from 'effect'
import { EditionReviewWork } from '~backend/modules/editorial-work/public.js'
import { EliImportLoading, EliImportStoring } from '~backend/modules/sources/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

export const execute = Effect.fn('SourceEditorial.BuildEliEditionCommand.execute')(
  function* (id: EliBuildId) {
    const eliImportLoading = yield* EliImportLoading
    const loaded = yield* eliImportLoading.load(id)

    if (Option.isNone(loaded)) {
      return false
    }

    const transaction = yield* Transaction
    const editionReviewWork = yield* EditionReviewWork
    const eliImportStoring = yield* EliImportStoring

    return yield* transaction.run(
      Effect.gen(function* () {
        const completed = yield* eliImportStoring.store(loaded.value)

        if (Option.isSome(completed)) {
          yield* editionReviewWork.register(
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

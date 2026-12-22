import { Uuid } from '@inzpro/domain/common/id'
import { DateTime, Effect } from 'effect'
import { RedactionService } from '~backend/modules/submissions/application/RedactionService.js'

export const purgeOriginal = Effect.fn('WorkItems.purgeOriginal')(function* (id: Uuid) {
  const redactionService = yield* RedactionService

  yield* redactionService.purge(id, yield* DateTime.now)
})

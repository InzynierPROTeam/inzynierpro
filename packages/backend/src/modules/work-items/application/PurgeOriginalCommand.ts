import { Uuid } from '@inzpro/domain/common/id'
import { DateTime, Effect } from 'effect'
import { RedactionService } from '~api/modules/submissions/application/redaction.service.js'

export const purgeOriginal = Effect.fn('WorkItems.purgeOriginal')(function* (id: Uuid) {
  const redactionService = yield* RedactionService

  yield* redactionService.purge(id, yield* DateTime.now)
})

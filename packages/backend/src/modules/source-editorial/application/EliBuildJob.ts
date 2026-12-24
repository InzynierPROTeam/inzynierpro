import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { Effect } from 'effect'
import { jobSkipped } from '~backend/runtime/jobs/JobQueue.js'

import { buildEliEdition } from './BuildEliEditionCommand.js'

export const handle = Effect.fn('SourceEditorial.handle')(function* (build: {
  readonly id: EliBuildId
}) {
  const isBuilt = yield* buildEliEdition(build.id)

  return isBuilt ? undefined : jobSkipped
})

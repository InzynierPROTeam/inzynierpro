import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { Effect } from 'effect'
import { jobSkipped } from '~backend/runtime/jobs/JobQueue.js'

import * as BuildEliEditionCommand from '../application/BuildEliEditionCommand.js'

export const handle = Effect.fn('SourceEditorial.EliBuildHandler.handle')(function* (build: {
  readonly id: EliBuildId
}) {
  const isBuilt = yield* BuildEliEditionCommand.execute(build.id)

  return isBuilt ? undefined : jobSkipped
})

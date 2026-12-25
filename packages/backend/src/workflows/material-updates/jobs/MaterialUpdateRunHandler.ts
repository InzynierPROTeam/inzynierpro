import { Effect } from 'effect'

import * as RunMaterialUpdatesCommand from '../application/RunMaterialUpdatesCommand.js'
import type { MaterialUpdateRunId } from '../domain/MaterialUpdate.js'

export const handle = Effect.fn('MaterialUpdateRunHandler.handle')(function* ({
  runId,
}: {
  readonly runId: MaterialUpdateRunId
}) {
  yield* RunMaterialUpdatesCommand.execute(runId)
})

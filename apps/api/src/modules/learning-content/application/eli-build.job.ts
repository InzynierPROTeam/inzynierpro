import { Effect } from 'effect'

import { buildEliEdition } from './build-eli-edition.command.js'
import { EliBuildQueue } from './eli-build.queue.js'

export const processEliBuilds = Effect.gen(function* () {
  const eliBuildQueue = yield* EliBuildQueue

  return yield* eliBuildQueue.process(({ id }) => buildEliEdition(id))
})

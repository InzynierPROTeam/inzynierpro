import { Effect } from 'effect'
import { EliBuildQueue } from '~api/modules/learning-content/application/eli-build.queue.js'

import { buildEliEdition } from './build-eli-edition.command.js'

export const processEliBuilds = Effect.gen(function* () {
  const eliBuildQueue = yield* EliBuildQueue

  return yield* eliBuildQueue.process(({ id }) => buildEliEdition(id))
})

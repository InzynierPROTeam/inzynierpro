import { Effect } from 'effect'
import { EliBuildQueue } from '~backend/modules/learning-content/application/EliBuildQueue.js'
import { jobSkipped } from '~backend/runtime/jobs/JobQueue.js'

import { buildEliEdition } from './BuildEliEditionCommand.js'

export const processEliBuilds = Effect.gen(function* () {
  const eliBuildQueue = yield* EliBuildQueue

  return yield* eliBuildQueue.process(({ id }) =>
    buildEliEdition(id).pipe(Effect.map(built => (built ? undefined : jobSkipped))),
  )
})

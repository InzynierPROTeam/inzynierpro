import { Effect } from 'effect'
import { EliBuildQueue } from '~backend/modules/learning-content/application/EliBuildQueue.js'

import { buildEliEdition } from './BuildEliEditionCommand.js'

export const processEliBuilds = Effect.gen(function* () {
  const eliBuildQueue = yield* EliBuildQueue

  return yield* eliBuildQueue.process(({ id }) => buildEliEdition(id))
})

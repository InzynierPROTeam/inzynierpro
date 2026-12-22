import { Effect } from 'effect'
import type { FileStorage } from '~api/modules/learning-content/application/file-storage.service.js'
import * as LearningContent from '~api/modules/learning-content/layers.js'

export const runWithFileStorage = <A, E>(operation: Effect.Effect<A, E, FileStorage>) =>
  Effect.runPromise(operation.pipe(Effect.provide(LearningContent.storage)))

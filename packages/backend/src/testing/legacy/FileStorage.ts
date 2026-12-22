import { Effect } from 'effect'
import type { FileStorage } from '~backend/modules/learning-content/application/FileStorageService.js'
import * as LearningContent from '~backend/modules/learning-content/layers.js'

export const runWithFileStorage = <A, E>(operation: Effect.Effect<A, E, FileStorage>) =>
  Effect.runPromise(operation.pipe(Effect.provide(LearningContent.storage)))

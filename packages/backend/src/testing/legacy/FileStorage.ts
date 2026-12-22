import { Effect } from 'effect'
import type { FileStorage } from '~backend/runtime/storage/FileStorage.js'
import * as S3FileStorage from '~backend/runtime/storage/S3FileStorage.js'

export const runWithFileStorage = <A, E>(operation: Effect.Effect<A, E, FileStorage>) =>
  Effect.runPromise(operation.pipe(Effect.provide(S3FileStorage.layer)))

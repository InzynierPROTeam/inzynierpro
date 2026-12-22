import { databaseLayerFromConfig } from '@inzpro/db'
import { Data, Layer, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { type JobQueueStoreOptions, jobQueueStoreLayer } from '~backend/runtime/jobs/JobQueue.js'

export const uniqueQueue = () => `test-${SecureRandom.uuidV7Unsafe()}`

export const makeTestStoreLayer = (options: JobQueueStoreOptions = {}) =>
  jobQueueStoreLayer({ pollInterval: '50 millis', ...options }).pipe(
    Layer.provideMerge(databaseLayerFromConfig),
  )

export const Greeting = Schema.Struct({ name: Schema.String })

export class ControlledFailure extends Data.TaggedError('ControlledFailure') {}

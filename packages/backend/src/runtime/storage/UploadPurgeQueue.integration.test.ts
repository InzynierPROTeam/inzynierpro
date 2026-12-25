import { expect } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'
import { jobQueueStoreLayer } from '~backend/runtime/jobs/JobQueue.js'
import { isKeptAfterFailure } from '~backend/testing/JobRetries.js'
import { onOwnServer } from '~backend/testing/OwnServer.js'
import { integration } from '~backend/testing/SharedApi.js'

import { UploadPurgeQueue } from './UploadPurgeQueue.js'

const queueing = Layer.mergeAll(UploadPurgeQueue.layer, JobBacklogReader.layer).pipe(
  Layer.provideMerge(jobQueueStoreLayer({ pollInterval: '50 millis' })),
)

integration('a failed job of the upload purges', it => {
  it.effect('is kept for another attempt', () =>
    Effect.gen(function* () {
      const uploadPurgeQueue = yield* UploadPurgeQueue

      expect(yield* isKeptAfterFailure(uploadPurgeQueue, {})).toBe(true)
    }).pipe(Effect.provide(onOwnServer('retry_uploads', queueing))),
  )
})

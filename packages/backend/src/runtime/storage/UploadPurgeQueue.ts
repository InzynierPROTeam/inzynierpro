import { Context, Effect, Layer, Schema } from 'effect'
import { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'

const makeUploadPurgeQueue = makeJobQueue({
  name: 'content-upload-purges',
  schema: Schema.Struct({}),
  maxAttempts: 10,
})

export class UploadPurgeQueue extends Context.Service<
  UploadPurgeQueue,
  Effect.Success<typeof makeUploadPurgeQueue>
>()('backend/runtime/storage/UploadPurgeQueue') {
  static readonly layer = Layer.effect(UploadPurgeQueue, makeUploadPurgeQueue)
}

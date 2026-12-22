import { Context, Effect, Layer, Schema } from 'effect'
import { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'

const makeContentUploadPurgeQueue = makeJobQueue({
  name: 'content-upload-purges',
  schema: Schema.Struct({}),
  maxAttempts: 10,
})

export class ContentUploadPurgeQueue extends Context.Service<
  ContentUploadPurgeQueue,
  Effect.Success<typeof makeContentUploadPurgeQueue>
>()('api/modules/learning-content/ContentUploadPurgeQueue') {
  static readonly layer = Layer.effect(ContentUploadPurgeQueue, makeContentUploadPurgeQueue)
}

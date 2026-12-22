import { AwsClient } from 'aws4fetch'
import { Config, Context, Effect, Layer, Redacted } from 'effect'
import { fileStorageEnv } from '~backend/runtime/config/Environment.js'
import type { FileStorageS3Config } from '~backend/runtime/storage/S3FileStorage.js'

const alreadyOwnedStatus = 409

const createBucket = (config: FileStorageS3Config) =>
  Effect.gen(function* () {
    const client = new AwsClient({
      accessKeyId: config.accessKeyId,
      secretAccessKey: Redacted.value(config.secretAccessKey),
      service: 's3',
      region: config.region,
    })

    const url = new URL(encodeURIComponent(config.bucket), config.endpoint)
    const response = yield* Effect.tryPromise(() => client.fetch(url, { method: 'PUT' }))

    if (!response.ok && response.status !== alreadyOwnedStatus) {
      return yield* Effect.die(new Error(`CreateBucket responded ${response.status}`))
    }
  })

export class TestBucket extends Context.Service<
  TestBucket,
  { readonly config: FileStorageS3Config }
>()('api/test/harness/TestBucket') {
  static readonly layer = Layer.effect(
    TestBucket,
    Effect.gen(function* () {
      const shared = yield* fileStorageEnv
      const poolId = yield* Config.String('VITEST_POOL_ID')
      const config = { ...shared, bucket: `${shared.bucket}-${poolId}` }

      yield* createBucket(config)

      return TestBucket.of({ config })
    }),
  )
}

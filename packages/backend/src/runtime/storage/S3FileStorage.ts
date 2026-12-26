import { ByteSize } from '@inzpro/domain/modules/learning-content/content-asset'
import { AwsClient } from 'aws4fetch'
import { Duration, Effect, Layer, Option, Redacted, Schema } from 'effect'
import { fileStorageEnv } from '~backend/runtime/config/Environment.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { FileStorage } from './FileStorage.js'

const hexadecimal = 16

const missingObjectStatus = 404
const requestTimeout = Duration.minutes(2)

export type FileStorageS3Config = {
  readonly endpoint: URL
  readonly region: string
  readonly bucket: string
  readonly accessKeyId: string
  readonly secretAccessKey: Redacted.Redacted<string>
}

export const configured = (config: FileStorageS3Config) =>
  Layer.sync(FileStorage, () => {
    const client = new AwsClient({
      accessKeyId: config.accessKeyId,
      secretAccessKey: Redacted.value(config.secretAccessKey),
      service: 's3',
      region: config.region,
    })

    const objectUrl = (key: string) => {
      const url = new URL(config.endpoint)
      const segments = [config.bucket, ...key.split('/')].map(encodeURIComponent)
      url.pathname = `${url.pathname.replace(/\/$/, '')}/${segments.join('/')}`

      return url
    }

    const sign = Effect.fn('Storage.S3FileStorage.sign')(function* (
      url: URL,
      lifetime: Duration.Duration,
      request: RequestInit,
    ) {
      url.searchParams.set('X-Amz-Expires', String(Math.floor(Duration.toSeconds(lifetime))))

      const signed = yield* Effect.tryPromise({
        try: () => client.sign(url, { ...request, aws: { signQuery: true, allHeaders: true } }),
        catch: cause => new InfrastructureError({ service: 'FileStorage', cause }),
      })

      return signed.url
    })

    const signGet = (url: URL, lifetime: Duration.Duration) =>
      sign(url, lifetime, { method: 'GET' })

    const send = Effect.fn('Storage.S3FileStorage.send')(function* (
      key: string,
      request: RequestInit,
    ) {
      return yield* Effect.tryPromise({
        try: interruption =>
          client.fetch(objectUrl(key), {
            ...request,
            signal: AbortSignal.any([
              interruption,
              AbortSignal.timeout(Duration.toMillis(requestTimeout)),
            ]),
          }),
        catch: cause => new InfrastructureError({ service: 'FileStorage', cause }),
      })
    })

    const refused = (operation: string, response: Response) =>
      new InfrastructureError({
        service: 'FileStorage',
        cause: `${operation} responded ${response.status}`,
      })

    return FileStorage.of({
      put: Effect.fn('Storage.S3FileStorage.put')(function* (file) {
        const response = yield* send(file.key, {
          method: 'PUT',
          headers: { 'content-type': file.mediaType },
          body: file.body.slice(),
        })

        if (!response.ok) {
          return yield* refused('PutObject', response)
        }
      }),
      storedSize: Effect.fn('Storage.S3FileStorage.storedSize')(function* (key) {
        const response = yield* send(key, { method: 'HEAD' })

        if (response.status === missingObjectStatus) {
          return Option.none<ByteSize>()
        }

        if (!response.ok) {
          return yield* refused('HeadObject', response)
        }

        const size = yield* Schema.decodeEffect(ByteSize)(
          Number(response.headers.get('content-length')),
        ).pipe(InfrastructureError.wrap('FileStorage'))

        return Option.some(size)
      }),
      read: Effect.fn('Storage.S3FileStorage.read')(function* (key) {
        const response = yield* send(key, { method: 'GET' })

        if (!response.ok) {
          return yield* refused('GetObject', response)
        }

        const body = yield* Effect.tryPromise({
          try: () => response.arrayBuffer(),
          catch: cause => new InfrastructureError({ service: 'FileStorage', cause }),
        })

        return new Uint8Array(body)
      }),
      remove: Effect.fn('Storage.S3FileStorage.remove')(function* (key) {
        const response = yield* send(key, { method: 'DELETE' })

        if (!response.ok) {
          return yield* refused('DeleteObject', response)
        }
      }),
      signedPutUrl: Effect.fn('Storage.S3FileStorage.signedPutUrl')(
        ({ key, mediaType, size }, lifetime) =>
          sign(objectUrl(key), lifetime, {
            method: 'PUT',
            headers: { 'content-type': mediaType, 'content-length': String(size) },
          }),
      ),
      signedGetUrl: Effect.fn('Storage.S3FileStorage.signedGetUrl')((key, lifetime) =>
        signGet(objectUrl(key), lifetime),
      ),
      signedDownloadUrl: Effect.fn('Storage.S3FileStorage.signedDownloadUrl')(
        (key, lifetime, fileName) => {
          const url = objectUrl(key)
          const asciiName = fileName.replace(/[^\x20-\x7e]|["\\]/gu, '_')

          const encodedName = encodeURIComponent(fileName).replace(
            /[!'()*]/gu,
            character => `%${character.charCodeAt(0).toString(hexadecimal).toUpperCase()}`,
          )

          url.searchParams.set(
            'response-content-disposition',
            asciiName === fileName
              ? `attachment; filename="${asciiName}"`
              : `attachment; filename="${asciiName}"; filename*=UTF-8''${encodedName}`,
          )

          return signGet(url, lifetime)
        },
      ),
    })
  })

export const layer = Layer.unwrap(Effect.map(fileStorageEnv, configured))

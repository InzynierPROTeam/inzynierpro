import { expect, layer } from '@effect/vitest'
import { Duration, Effect } from 'effect'
import { SecureRandom } from 'effect/crypto'

import { FileStorage } from './FileStorage.js'
import * as S3FileStorage from './S3FileStorage.js'

const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

const uniqueKey = (name: string) => `test/${SecureRandom.uuidV7Unsafe()}/${name}`

const stored = Effect.gen(function* () {
  const fileStorage = yield* FileStorage
  const key = uniqueKey('schody.png')

  yield* fileStorage.put({ key, mediaType: 'image/png', body: bytes })

  return key
})

const signedGetUrl = (key: string) =>
  FileStorage.use(fileStorage => fileStorage.signedGetUrl(key, Duration.hours(1)))

const read = (url: string | URL) =>
  Effect.promise(async () => {
    const response = await fetch(url)

    return {
      status: response.status,
      mediaType: response.headers.get('content-type'),
      disposition: response.headers.get('content-disposition'),
      body: new Uint8Array(await response.arrayBuffer()),
    }
  })

layer(S3FileStorage.layer, { excludeTestServices: true })('object storage', it => {
  it.effect('serves a stored file through its signed address for the requested lifetime', () =>
    Effect.gen(function* () {
      const url = yield* signedGetUrl(yield* stored)

      expect(new URL(url).searchParams.get('X-Amz-Expires')).toBe('3600')
      expect(yield* read(url)).toMatchObject({ status: 200, mediaType: 'image/png', body: bytes })
    }),
  )

  it.effect('refuses a stored file without a signature or with an altered one', () =>
    Effect.gen(function* () {
      const url = new URL(yield* signedGetUrl(yield* stored))

      expect((yield* read(`${url.origin}${url.pathname}`)).status).toBe(403)

      url.searchParams.set('X-Amz-Signature', '0'.repeat(64))

      expect((yield* read(url)).status).toBe(403)
    }),
  )

  it.effect('reads a file that was never stored as missing', () =>
    Effect.gen(function* () {
      const url = yield* signedGetUrl(uniqueKey('missing.png'))

      expect((yield* read(url)).status).toBe(404)
    }),
  )

  it.effect('serves a signed download as a named attachment', () =>
    Effect.gen(function* () {
      const fileStorage = yield* FileStorage
      const key = yield* stored

      const url = yield* fileStorage.signedDownloadUrl(key, Duration.hours(1), 'schody.png')

      expect(yield* read(url)).toMatchObject({
        status: 200,
        disposition: 'attachment; filename="schody.png"',
        body: bytes,
      })
    }),
  )
})

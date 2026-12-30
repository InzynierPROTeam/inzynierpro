import { expect } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { strToU8, zipSync } from 'fflate'
import sharp from 'sharp'
import * as S3FileStorage from '~backend/runtime/storage/S3FileStorage.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'
import { TestBucket } from '~backend/testing/TestBucket.js'

import ids from './assets/candidate-identifiers.json' with { type: 'json' }
import { importCandidates } from './CandidateArchive.js'

const external = (n: number) => ids[n] ?? ''
const path = 'PIIB/konstrukcyjno-budowlana/kierowanie/bez-ograniczen'
const image = external(3)
const key = `assets/${image}.png`

const record = {
  kind: 'oral',
  question: `Przykład ![rysunek](asset:${image})`,
  classification: { documentId: external(4), paths: [path] },
  statistics: { independentReports: 3 },
}

const archive = (
  png: Uint8Array,
  extra: Record<string, string> = {},
  files: Record<string, Uint8Array> = {},
) =>
  zipSync({
    'manifest.json': strToU8(
      JSON.stringify({
        format: 'inzynierpro.candidates',
        version: 2,
        catalogue: 'catalogue.json',
        batches: ['batch.json'],
        assets: [{ id: image, path: key, mediaType: 'image/png' }],
        counts: { oral: 2, written: 0 },
      }),
    ),
    'catalogue.json': strToU8(
      JSON.stringify({
        documents: [
          {
            id: external(4),
            title: 'Ustawa',
            officialUrl: 'https://eli.gov.pl/api/acts/DU/1994/414/text.html',
          },
        ],
        categories: [],
        subcategories: [],
      }),
    ),
    'batch.json': strToU8(
      JSON.stringify([
        { ...record, externalId: external(10).toUpperCase() },
        { ...record, externalId: external(11), ...extra },
      ]),
    ),
    [key]: png,
    ...files,
  })

const storage = Layer.unwrap(
  TestBucket.use(({ config }) => Effect.succeed(S3FileStorage.configured(config))),
)

integration('one-time candidate archive', shared => {
  shared.layer(onTestDatabase(Layer.merge(storage, StoredFiles.layer)))(it => {
    it.effect(
      'checks the entire input before writing, keeps variants and skips an identical rerun',
      () =>
        Effect.gen(function* () {
          const png = yield* Effect.tryPromise(() =>
            sharp({ create: { width: 2, height: 2, channels: 3, background: 'white' } })
              .png()
              .toBuffer(),
          )

          for (const invalid of [
            archive(png, { question: `![a](asset:${external(9)})` }),
            archive(png, { JonathanSmith: 'private' }),
            archive(png, { question: 'private@example.com' }),
            archive(png, {}, { '../bad': png }),
            archive(strToU8('bad')),
          ]) {
            const failure = yield* Effect.flip(importCandidates(invalid))
            expect(JSON.stringify(failure)).not.toContain('private')
            expect(JSON.stringify(failure)).not.toContain('JonathanSmith')
          }

          const bytes = archive(png)

          const [first, concurrent] = yield* overlap(
            importCandidates(bytes),
            importCandidates(bytes),
          )

          expect(concurrent).toMatchObject({ inserted: 0, skipped: 2, images: 0 })
          expect(first).toMatchObject({
            inserted: 2,
            skipped: 0,
            oral: 2,
            written: 0,
            images: 1,
            mappedDocuments: 1,
            mappedPaths: 1,
          })
          expect(yield* importCandidates(bytes)).toMatchObject({
            inserted: 0,
            skipped: 2,
            images: 0,
          })
        }),
    )
  })
})

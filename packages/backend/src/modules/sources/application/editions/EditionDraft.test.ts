import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as EditionStubs from '../../testing/EditionStubs.js'
import { day, editionId, pdfAsset, pdfAssetId, sourceEdition } from '../../testing/SourceSamples.js'
import * as EditionDraft from './EditionDraft.js'

describe('lockDraft', () => {
  it.effect.each([
    { situation: 'a draft', edition: Option.some(sourceEdition()), failure: undefined },
    {
      situation: 'a published edition',
      edition: Option.some(sourceEdition({ publishedAt: Option.some(day('2025-02-01')) })),
      failure: 'SourceConflict',
    },
    { situation: 'no edition', edition: Option.none(), failure: 'ReferenceDocumentNotFound' },
  ])('locks before it reads $situation', ({ edition, failure }) => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const result = yield* EditionDraft.lockDraft(editionId).pipe(
        Effect.as(undefined),
        Effect.catch(error => Effect.succeed(error._tag)),
      )

      expect(result).toBe(failure)
      expect(journal.entries).toEqual([`lock edition ${editionId}`, 'read edition'])
    }).pipe(Effect.provide(EditionStubs.storedEdition(journal, edition)))
  })
})

describe('requireFile', () => {
  const settings = { availability: 'pdf_only' as const, downloadable: true }

  it.effect.each([
    { situation: 'a stored file', stored: Option.some(pdfAsset), ok: true },
    { situation: 'a file that is not stored', stored: Option.none(), ok: false },
  ])('accepts only $situation', ({ stored, ok }) =>
    Effect.gen(function* () {
      const exit = yield* Effect.exit(
        EditionDraft.requireFile({ ...settings, pdfAssetId: Option.some(pdfAssetId) }),
      )

      expect(exit._tag).toBe(ok ? 'Success' : 'Failure')
    }).pipe(Effect.provide(Layer.mock(StoredFiles, { pdf: () => Effect.succeed(stored) }))),
  )
})

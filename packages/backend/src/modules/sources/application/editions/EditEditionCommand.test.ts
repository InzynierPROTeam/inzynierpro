import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as EditionStubs from '../../testing/EditionStubs.js'
import { editionId, pdfAsset, pdfAssetId, sourceEdition } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as EditEditionCommand from './EditEditionCommand.js'

const { manager } = SourceUploadStubs

describe('EditEditionCommand', () => {
  it.effect.each([
    { situation: 'the file stays', replaced: false, officialFiles: true, edited: true },
    {
      situation: 'a file of its own is replaced',
      replaced: true,
      officialFiles: false,
      edited: true,
    },
    {
      situation: 'official files would lose their main file',
      replaced: true,
      officialFiles: true,
      edited: false,
    },
  ])('decides when $situation', ({ replaced, officialFiles, edited }) => {
    const journal = makeJournal()
    const current = sourceEdition({ pdfAssetId: Option.some(pdfAssetId) })

    const services = Layer.mergeAll(
      journal.transaction,
      SourceUploadStubs.staffServices(journal),
      EditionStubs.storedEdition(journal, Option.some(current)),
      Layer.mock(StoredFiles, { pdf: () => Effect.succeedSome(pdfAsset) }),
      Layer.mock(SourceReader, { hasOfficialFiles: () => Effect.succeed(officialFiles) }),
    )

    return Effect.gen(function* () {
      const exit = yield* Effect.exit(
        EditEditionCommand.execute({
          actorId: manager,
          editionId,
          edition: replaced ? sourceEdition() : { ...current, label: 'New' },
        }),
      )

      expect(exit._tag).toBe(edited ? 'Success' : 'Failure')
      expect(journal.entries.includes(`edit ${editionId}`)).toBe(edited)
      expect(journal.entries.indexOf(`lock edition ${editionId}`)).toBeLessThan(
        journal.entries.indexOf('read edition'),
      )
    }).pipe(Effect.provide(services))
  })
})

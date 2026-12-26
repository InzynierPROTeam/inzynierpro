import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { makeJournal } from '~backend/testing/Journal.js'

import {
  documentId,
  editionId,
  sourceDocument,
  sourceEdition,
} from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { EditionRepository } from '../ports/EditionRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as CreateEditionCommand from './CreateEditionCommand.js'

const { manager } = SourceUploadStubs

describe('CreateEditionCommand', () => {
  it.effect.each([
    { situation: 'a stored document', stored: true, downloadable: false, failure: undefined },
    {
      situation: 'a missing document',
      stored: false,
      downloadable: false,
      failure: 'ReferenceDocumentNotFound',
    },
    {
      situation: 'a download without a file',
      stored: true,
      downloadable: true,
      failure: 'SourceConflict',
    },
  ])('decides on $situation', ({ stored, downloadable, failure }) => {
    const journal = makeJournal()

    const services = Layer.mergeAll(
      journal.transaction,
      SourceUploadStubs.staffServices(journal),
      Layer.mock(StoredFiles, {}),
      Layer.mock(SourceReader, {
        find: () => Effect.succeed(stored ? Option.some(sourceDocument()) : Option.none()),
      }),
      Layer.mock(EditionRepository, {
        create: edition =>
          journal.note(`create in ${edition.documentId}`).pipe(Effect.as({ id: editionId })),
      }),
    )

    return Effect.gen(function* () {
      const result = yield* CreateEditionCommand.execute({
        actorId: manager,
        documentId,
        edition: sourceEdition({ downloadable }),
      }).pipe(
        Effect.as(undefined),
        Effect.catch(error => Effect.succeed(error._tag)),
      )

      expect(result).toBe(failure)
      expect(journal.entries.includes(`create in ${documentId}`)).toBe(failure === undefined)
      expect(journal.entries.at(-1)).toBe(failure === undefined ? 'commit' : 'rollback')
    }).pipe(Effect.provide(services))
  })
})

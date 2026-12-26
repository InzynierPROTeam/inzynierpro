import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { documentId, sourceDocument } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { ReferenceDocumentRepository } from '../ports/ReferenceDocumentRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as CreateDocumentCommand from './CreateDocumentCommand.js'

const { manager } = SourceUploadStubs

const run = (holder = Option.none<ReturnType<typeof sourceDocument>>()) => {
  const journal = makeJournal()

  const services = Layer.mergeAll(
    journal.transaction,
    SourceUploadStubs.staffServices(journal),
    Layer.mock(SourceReader, { byCode: () => Effect.succeed(holder) }),
    Layer.mock(ReferenceDocumentRepository, {
      create: document =>
        journal.note(`create ${document.code}`).pipe(Effect.as({ id: documentId })),
    }),
  )

  const creating = CreateDocumentCommand.execute({ actorId: manager, document: sourceDocument() })

  return { journal, creating: creating.pipe(Effect.provide(services)) }
}

describe('CreateDocumentCommand', () => {
  it.effect('creates the document under the permission lock and records it', () => {
    const { journal, creating } = run()

    return Effect.gen(function* () {
      expect(yield* creating).toEqual({ id: documentId })
      expect(journal.entries).toEqual([
        'begin',
        `lock sources:manage of ${manager}`,
        'create building-law',
        `activity create_document ${documentId}`,
        'commit',
      ])
    })
  })

  it.effect('creates nothing when the code is taken', () => {
    const { journal, creating } = run(Option.some(sourceDocument()))

    return Effect.gen(function* () {
      expect((yield* Effect.flip(creating))._tag).toBe('SourceConflict')
      expect(journal.entries).toEqual(['begin', `lock sources:manage of ${manager}`, 'rollback'])
    })
  })
})

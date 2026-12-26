import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { documentId, sourceDocument } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { ReferenceDocumentRepository } from '../ports/ReferenceDocumentRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as EditDocumentCommand from './EditDocumentCommand.js'

const { manager } = SourceUploadStubs

const run = (stored: Option.Option<ReturnType<typeof sourceDocument>>) => {
  const journal = makeJournal()

  const services = Layer.mergeAll(
    journal.transaction,
    SourceUploadStubs.staffServices(journal),
    Layer.mock(SourceReader, {
      find: () => Effect.succeed(stored),
      byCode: () => Effect.succeed(stored),
    }),
    Layer.mock(ReferenceDocumentRepository, {
      edit: document => journal.note(`edit ${document.id} to ${document.title}`),
    }),
  )

  const editing = EditDocumentCommand.execute({
    actorId: manager,
    documentId,
    document: sourceDocument({ title: 'New title' }),
  })

  return { journal, editing: editing.pipe(Effect.provide(services)) }
}

describe('EditDocumentCommand', () => {
  it.effect('edits the document, which may keep its own code', () => {
    const { journal, editing } = run(Option.some(sourceDocument()))

    return Effect.gen(function* () {
      yield* editing

      expect(journal.entries).toContain(`edit ${documentId} to New title`)
      expect(journal.entries.at(-2)).toBe(`activity edit_document ${documentId}`)
    })
  })

  it.effect('edits nothing for a document that does not exist', () => {
    const { journal, editing } = run(Option.none())

    return Effect.gen(function* () {
      expect((yield* Effect.flip(editing))._tag).toBe('ReferenceDocumentNotFound')
      expect(journal.entries.at(-1)).toBe('rollback')
    })
  })
})

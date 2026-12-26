import { describe, expect, it } from '@effect/vitest'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { SyllabusNotFound, SyllabusRefused } from '../../domain/syllabi/SyllabusErrors.js'
import { documentId, pathId } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { PathScopeReader } from '../ports/PathScopeReader.js'
import { PathScopeRepository } from '../ports/PathScopeRepository.js'
import * as ReorderPathDocumentsCommand from './ReorderPathDocumentsCommand.js'

const { manager } = SourceUploadStubs

const otherDocumentId = ReferenceDocumentId.make('0198a000-0000-7000-8000-000000000069')

const reordering = ({
  documentIds = [otherDocumentId, documentId],
  onPath = [documentId, otherDocumentId],
}: {
  readonly documentIds?: ReadonlyArray<ReferenceDocumentId>
  readonly onPath?: ReadonlyArray<ReferenceDocumentId>
} = {}) => {
  const journal = makeJournal()

  const reorder = ReorderPathDocumentsCommand.execute({
    actorId: manager,
    pathId,
    documentIds,
  }).pipe(
    Effect.provide(
      Layer.mergeAll(
        journal.transaction,
        SourceUploadStubs.staffServices(journal),
        Layer.mock(PathScopeReader, {
          documents: () =>
            Effect.succeed(onPath.map(id => ({ id, abbreviation: 'PB', title: 'Law' }))),
        }),
        Layer.mock(PathScopeRepository, {
          lock: () => Effect.void,
          reorder: (_pathId, ordered) => journal.note(`order ${ordered.join()}`),
        }),
      ),
    ),
  )

  return { journal, reorder }
}

describe('ReorderPathDocumentsCommand', () => {
  it.effect('saves the new order of the path and logs it', () => {
    const { journal, reorder } = reordering()

    return Effect.gen(function* () {
      yield* reorder

      expect(journal.entries).toContain(`order ${otherDocumentId},${documentId}`)
      expect(journal.entries).toContain(`activity reorder_path_documents ${pathId}`)
    })
  })

  it.effect.each([
    { situation: 'a path without documents', given: { onPath: [] }, error: new SyllabusNotFound() },
    {
      situation: 'an order leaving a document out',
      given: { documentIds: [documentId] },
      error: new SyllabusRefused({ reason: 'incompleteOrder' }),
    },
  ])('refuses $situation', ({ given, error }) => {
    const { journal, reorder } = reordering(given)

    return Effect.gen(function* () {
      expect(yield* Effect.flip(reorder)).toEqual(error)
      expect(journal.entries.at(-1)).toBe('rollback')
    })
  })
})

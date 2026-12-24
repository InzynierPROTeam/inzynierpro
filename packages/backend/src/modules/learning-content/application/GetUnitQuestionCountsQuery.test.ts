import { describe, expect, it } from '@effect/vitest'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Layer } from 'effect'
import { PathPermissionDenied, PreparationAccess } from '~backend/modules/preparation/public.js'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'

import * as fix from '../testing/EditingStubs.js'
import * as GetUnitQuestionCountsQuery from './GetUnitQuestionCountsQuery.js'
import { LinkedQuestionReader } from './ports/LinkedQuestionReader.js'

const code = ReferenceDocumentCode.make('pb')
const editionId = DocumentEditionId.make('60000000-0000-7000-8000-000000000002')

const world = ({ refused = false } = {}) => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    Layer.mock(PreparationAccess, {
      require: (...args) =>
        recorder
          .answers('require path', { accessScope: 'both' })(...args)
          .pipe(
            Effect.andThen(
              refused
                ? Effect.fail(new PathPermissionDenied())
                : // SAFETY: the query reads only the access scope of the assignment.
                  Effect.succeed({ accessScope: 'both' } as never),
            ),
          ),
    }),
    Layer.mock(ReferenceDocuments, {
      // SAFETY: the query reads only the document and edition identifiers.
      requireFullContent: recorder.answers('require document', {
        id: fix.documentId,
        edition: { id: editionId },
      } as never),
    }),
    Layer.mock(LinkedQuestionReader, {
      // SAFETY: the query hands the answer on unread.
      unitQuestionCounts: recorder.answers('read', 'answer' as never),
    }),
  )

  return { recorder, layer }
}

const query = GetUnitQuestionCountsQuery.execute({
  userId: fix.actorId,
  pathId: fix.firstPathId,
  code,
})

describe('counting the questions linked to each unit', () => {
  it.effect('reads the current document of a path the learner may study', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      expect(yield* query).toBe('answer')
      expect(recorder.calls.get('require path')).toEqual([fix.actorId, fix.firstPathId])
      expect(recorder.calls.get('read')).toEqual([
        { pathId: fix.firstPathId, documentId: fix.documentId },
        'both',
        editionId,
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('reads nothing of a path the learner may not study', () => {
    const { recorder, layer } = world({ refused: true })

    return Effect.gen(function* () {
      expect((yield* Effect.flip(query))._tag).toBe('PathPermissionDenied')
      expect(recorder.entries).toEqual(['require path'])
    }).pipe(Effect.provide(layer))
  })
})

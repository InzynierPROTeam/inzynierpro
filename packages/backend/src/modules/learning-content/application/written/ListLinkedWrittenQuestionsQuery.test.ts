import { describe, expect, it } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ReferenceDocumentCode } from '@inzpro/domain/modules/learning-content/reference-document'
import { writtenExamAccess } from '@inzpro/domain/modules/preparation/exam-access'
import { Effect, Layer } from 'effect'
import { PathPermissionDenied, PreparationAccess } from '~backend/modules/preparation/public.js'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'

import * as fix from '../../testing/EditingStubs.js'
import { LinkedQuestionReader } from '../ports/LinkedQuestionReader.js'
import * as ListLinkedWrittenQuestionsQuery from './ListLinkedWrittenQuestionsQuery.js'

const code = ReferenceDocumentCode.make('pb')
const address = DocumentSectionAddress.make('art:1')
const page = { limit: PageLimit.make(10) }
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
      linkedWrittenQuestions: recorder.answers('read', 'answer' as never),
    }),
  )

  return { recorder, layer }
}

const query = ListLinkedWrittenQuestionsQuery.execute({
  userId: fix.actorId,
  pathId: fix.firstPathId,
  code,
  address,
  page,
})

describe('listing the questions linked to a unit', () => {
  it.effect('reads the current document of a path the learner may study', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      expect(yield* query).toBe('answer')
      expect(recorder.calls.get('require path')).toEqual([
        fix.actorId,
        fix.firstPathId,
        { part: writtenExamAccess },
      ])
      expect(recorder.calls.get('read')).toEqual([
        { pathId: fix.firstPathId, documentId: fix.documentId },
        address,
        page,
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

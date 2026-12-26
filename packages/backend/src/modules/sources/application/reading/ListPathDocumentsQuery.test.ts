import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import * as SourceAccessStubs from '../../testing/SourceAccessStubs.js'
import { learner, pathId } from '../../testing/SourceSamples.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import * as ListPathDocumentsQuery from './ListPathDocumentsQuery.js'

describe('ListPathDocumentsQuery', () => {
  it.effect.each([
    { refused: false, result: 0 },
    { refused: true, result: 'PathPermissionDenied' },
  ])('lists documents only of an open path: $refused', ({ refused, result }) => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const listed = yield* ListPathDocumentsQuery.execute({
        userId: learner,
        pathId,
        page: {},
      }).pipe(
        Effect.map(found => found.data.length),
        Effect.catch(error => Effect.succeed(error._tag)),
      )

      expect(listed).toBe(result)
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          SourceAccessStubs.pathAccess(journal, { refused }),
          Layer.mock(ReferenceDocumentReader, {
            pathDocuments: () => Effect.succeed({ data: [], meta: { hasMore: false } }),
          }),
        ),
      ),
    )
  })
})

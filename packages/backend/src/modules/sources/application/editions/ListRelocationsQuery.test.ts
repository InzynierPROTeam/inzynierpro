import { describe, expect, it } from '@effect/vitest'
import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import { Effect, Layer } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { ReferenceDocumentNotFound } from '../../domain/SourceErrors.js'
import { editionId, sourceEdition } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { SourceReader } from '../ports/SourceReader.js'
import { ReferenceDocuments } from '../ReferenceDocuments.js'
import * as ListRelocationsQuery from './ListRelocationsQuery.js'

describe('ListRelocationsQuery', () => {
  it.effect.each([
    { situation: 'a stored one', refused: false, stored: true, result: 'found' },
    {
      situation: 'a missing one',
      refused: false,
      stored: false,
      result: 'ReferenceDocumentNotFound',
    },
    { situation: 'a stranger', refused: true, stored: true, result: 'StaffPermissionMissing' },
  ])('answers for $situation', ({ refused, stored, result }) => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const found = yield* ListRelocationsQuery.execute({
        actorId: SourceUploadStubs.manager,
        editionId,
        page: {},
      }).pipe(
        Effect.as('found'),
        Effect.catch(error => Effect.succeed(error._tag)),
      )

      expect(found).toBe(result)
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          SourceUploadStubs.staffServices(journal, { refusedAtOnce: refused }),
          Layer.mock(ReferenceDocuments, {
            requireEdition: () =>
              stored
                ? Effect.succeed(sourceEdition())
                : Effect.fail(new ReferenceDocumentNotFound()),
          }),
          Layer.mock(SourceReader, {
            relocations: () =>
              Effect.succeed({
                data: [],
                meta: { total: 0, page: PageNumber.make(1), limit: PageLimit.make(20), offset: 0 },
              }),
          }),
        ),
      ),
    )
  })
})

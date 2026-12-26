import { describe, expect, it } from '@effect/vitest'
import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { documentId, sourceDocument } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as ListEditionsQuery from './ListEditionsQuery.js'

describe('ListEditionsQuery', () => {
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
      const found = yield* ListEditionsQuery.execute({
        actorId: SourceUploadStubs.manager,
        documentId,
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
          Layer.mock(SourceReader, {
            find: () => Effect.succeed(stored ? Option.some(sourceDocument()) : Option.none()),
            editions: () =>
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

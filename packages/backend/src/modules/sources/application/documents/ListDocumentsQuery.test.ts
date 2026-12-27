import { describe, expect, it } from '@effect/vitest'
import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import { sourceDocument } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as ListDocumentsQuery from './ListDocumentsQuery.js'

const page = {
  data: [sourceDocument()],
  meta: { total: 1, page: PageNumber.make(1), limit: PageLimit.make(20), offset: 0 },
}

describe('ListDocumentsQuery', () => {
  it.effect.each([
    { refused: false, result: 1 },
    { refused: true, result: 'StaffPermissionMissing' },
  ])('lists documents only for those who manage sources: $refused', ({ refused, result }) => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const listed = yield* ListDocumentsQuery.execute({
        actorId: SourceUploadStubs.manager,
        page: {},
        search: Option.none(),
      }).pipe(
        Effect.map(found => found.data.length),
        Effect.catch(error => Effect.succeed(error._tag)),
      )

      expect(listed).toBe(result)
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          SourceUploadStubs.staffServices(journal, { refusedAtOnce: refused }),
          Layer.mock(SourceReader, { list: () => Effect.succeed(page) }),
        ),
      ),
    )
  })
})

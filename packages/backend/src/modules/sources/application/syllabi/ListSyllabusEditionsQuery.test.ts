import { describe, expect, it } from '@effect/vitest'
import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import { Effect, Layer, Option } from 'effect'
import { StaffPermissionMissing } from '~backend/modules/staff/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { syllabusEditionSample } from '../../testing/SyllabusSamples.js'
import { SyllabusReader } from '../ports/SyllabusReader.js'
import * as ListSyllabusEditionsQuery from './ListSyllabusEditionsQuery.js'

const page = {
  data: [syllabusEditionSample],
  meta: { total: 1, page: PageNumber.make(1), limit: PageLimit.make(20), offset: 0 },
}

const listing = (refused = false) =>
  ListSyllabusEditionsQuery.execute({
    actorId: SourceUploadStubs.manager,
    seriesId: Option.none(),
    page: { limit: PageLimit.make(20), sortBy: undefined, sortDirection: undefined },
  }).pipe(
    Effect.provide(
      Layer.mergeAll(
        SourceUploadStubs.staffServices(makeJournal(), { refusedAtOnce: refused }),
        Layer.mock(SyllabusReader, { editions: () => Effect.succeed(page) }),
      ),
    ),
  )

describe('ListSyllabusEditionsQuery', () => {
  it.effect('answers the editions to a member with the source permission', () =>
    Effect.gen(function* () {
      expect(yield* listing()).toEqual(page)
      expect(yield* Effect.flip(listing(true))).toEqual(
        new StaffPermissionMissing({ permission: 'sources:manage' }),
      )
    }),
  )
})

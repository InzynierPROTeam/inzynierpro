import { describe, expect, it } from '@effect/vitest'
import { PageLimit, PageNumber } from '@inzpro/domain/common/pagination'
import { Effect, Layer } from 'effect'

import * as fix from '../testing/BlueprintStubs.js'
import * as GetManagedExamBlueprintsQuery from './GetManagedExamBlueprintsQuery.js'
import { ExamBlueprintReader } from './ports/ExamBlueprintReader.js'

const reading = GetManagedExamBlueprintsQuery.execute({ actorId: fix.actorId, page: {} })

const page = {
  data: [fix.blueprint],
  meta: { total: 1, page: PageNumber.make(1), limit: PageLimit.make(25), offset: 0 },
}

const world = ({ refused = false } = {}) =>
  Layer.merge(
    fix.makeStaffJournal({ refused }).staff,
    Layer.mock(ExamBlueprintReader, { managedPage: () => Effect.succeed(page) }),
  )

describe('reading the exam blueprints to manage', () => {
  it.effect('returns a page of them', () =>
    Effect.gen(function* () {
      expect(yield* reading).toEqual(page)
    }).pipe(Effect.provide(world())),
  )

  it.effect('is refused to staff without the permission', () =>
    Effect.gen(function* () {
      expect((yield* Effect.flip(reading))._tag).toBe('StaffPermissionMissing')
    }).pipe(Effect.provide(world({ refused: true }))),
  )
})

import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { EditionReviewItems, EditionReviewWork } from '~backend/modules/editorial-work/public.js'
import { EditionPublication } from '~backend/modules/sources/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import {
  actorId,
  buildId,
  itemId,
  refusalOf,
  sourceEditorialStubs,
  toEditionId,
} from '../testing/SourceEditorialStubs.js'
import * as PublishReviewedEditionCommand from './PublishReviewedEditionCommand.js'

const publish = PublishReviewedEditionCommand.execute({ actorId, itemId })

const published = { id: toEditionId }

const stubs = (permitted = true) => {
  const { entries, layer } = sourceEditorialStubs({ permitted })
  const { entries: publications, note } = makeJournal()

  return {
    entries,
    publications,
    layer: Layer.mergeAll(
      layer,
      Layer.mock(EditionReviewItems)({
        links: () => Effect.succeed({ editionId: toEditionId, buildId }),
      }),
      Layer.mock(EditionPublication)({
        publishReviewed: () => note('publish edition').pipe(Effect.as(published)),
      }),
      Layer.mock(EditionReviewWork)({ finish: () => note('finish review') }),
    ),
  }
}

describe('PublishReviewedEditionCommand', () => {
  it.effect('publishes the edition and finishes its review under the access lock', () => {
    const { entries, publications, layer } = stubs()

    return Effect.gen(function* () {
      expect(yield* publish).toBe(published)
      expect(entries).toEqual(['begin', 'lock staff access', 'require work_items:handle', 'commit'])
      expect(publications).toEqual(['publish edition', 'finish review'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('publishes nothing without the permission', () => {
    const { publications, layer } = stubs(false)

    return Effect.gen(function* () {
      expect(yield* refusalOf(publish)).toBe('StaffPermissionMissing')
      expect(publications).toEqual([])
    }).pipe(Effect.provide(layer))
  })
})
